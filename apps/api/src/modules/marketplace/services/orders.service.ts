import {
  Injectable,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  BadGatewayException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import type { Connection } from 'mongoose';
import { randomUUID } from 'node:crypto';

import { Order, OrderDocument } from '../schemas/order.schema';
import { Product, ProductDocument } from '../schemas/product.schema';
import { Store, StoreDocument } from '../schemas/store.schema';

import { CreateOrderDto } from '../dto/create-order.dto';

import { UsersService } from '../../../core/users/users.service';
import { PaystackService } from '../payments/paystack.service';

@Injectable()
export class OrdersService {
  constructor(
    @InjectConnection()
    private readonly connection: Connection,

    @InjectModel(Order.name)
    private readonly orderModel: Model<OrderDocument>,

    @InjectModel(Product.name)
    private readonly productModel: Model<ProductDocument>,

    @InjectModel(Store.name)
    private readonly storeModel: Model<StoreDocument>,

    private readonly usersService: UsersService,
    private readonly paystackService: PaystackService,
  ) {}

  async checkout(dto: CreateOrderDto, buyerId: string) {
    if (!Types.ObjectId.isValid(dto.storeId)) {
      throw new BadRequestException('Invalid store ID');
    }

    if (!Types.ObjectId.isValid(buyerId)) {
      throw new BadRequestException('Invalid buyer ID');
    }

    const reference = `MP-${randomUUID()}`;
    const session = await this.connection.startSession();

    let createdOrder: OrderDocument | null = null;

    try {
      createdOrder = await session.withTransaction(
        async (): Promise<OrderDocument> => {
          const quantities = new Map<string, number>();

          for (const item of dto.items) {
            if (!Types.ObjectId.isValid(item.productId)) {
              throw new BadRequestException('Invalid product ID');
            }

            const currentQuantity =
              quantities.get(item.productId) || 0;

            const newQuantity = currentQuantity + item.quantity;

            if (!Number.isSafeInteger(newQuantity) || newQuantity > 100) {
              throw new BadRequestException(
                'Product quantity cannot exceed 100',
              );
            }

            quantities.set(item.productId, newQuantity);
          }

          const store = await this.storeModel
            .findById(dto.storeId)
            .session(session)
            .exec();

          if (!store) {
            throw new NotFoundException('Store not found');
          }

          const orderItems: Array<{
            product: Types.ObjectId;
            title: string;
            unitPriceCents: number;
            quantity: number;
          }> = [];

          let totalCents = 0;

          for (const [productId, quantity] of quantities) {
            const product = await this.productModel
              .findOneAndUpdate(
                {
                  _id: new Types.ObjectId(productId),
                  store: store._id,
                  active: true,
                  stock: { $gte: quantity },
                },
                {
                  $inc: { stock: -quantity },
                },
                {
                  new: true,
                  session,
                },
              )
              .exec();

            if (!product) {
              throw new ConflictException(
                `Product ${productId} is unavailable or has insufficient stock`,
              );
            }

            const lineTotal = product.priceCents * quantity;

            if (!Number.isSafeInteger(lineTotal)) {
              throw new BadRequestException(
                'Product total exceeds the supported amount',
              );
            }

            totalCents += lineTotal;

            if (!Number.isSafeInteger(totalCents)) {
              throw new BadRequestException(
                'Order total exceeds the supported amount',
              );
            }

            orderItems.push({
              product: product._id,
              title: product.title,
              unitPriceCents: product.priceCents,
              quantity,
            });
          }

          const orders = await this.orderModel.create(
            [
              {
                buyer: new Types.ObjectId(buyerId),
                store: store._id,
                items: orderItems,
                totalCents,
                currency: 'KES',
                reference,
                status: 'pending_payment',
              },
            ],
            { session },
          );

          const order = orders[0];

          if (!order) {
            throw new BadGatewayException(
              'Could not create the order',
            );
          }

          return order;
        },
      );
    } finally {
      await session.endSession();
    }

    if (!createdOrder) {
      throw new BadGatewayException(
        'Could not create the order',
      );
    }

    try {
      const buyer = await this.usersService.findOne(buyerId);

      const payment =
        await this.paystackService.initializeTransaction(
          buyer.email,
          createdOrder.totalCents,
          createdOrder.reference,
        );

      return {
        orderId: createdOrder._id.toString(),
        reference: payment.reference,
        authorizationUrl: payment.authorizationUrl,
        accessCode: payment.accessCode,
        totalCents: createdOrder.totalCents,
        currency: createdOrder.currency,
        status: createdOrder.status,
      };
    } catch (error) {
      await this.cancelAndRestoreStock(
        createdOrder._id.toString(),
      );

      throw error;
    }
  }

  private async cancelAndRestoreStock(orderId: string) {
    const session = await this.connection.startSession();

    try {
      await session.withTransaction(async () => {
        const order = await this.orderModel
          .findOne({
            _id: new Types.ObjectId(orderId),
            status: 'pending_payment',
          })
          .session(session)
          .exec();

        if (!order) {
          return;
        }

        for (const item of order.items) {
          await this.productModel
            .updateOne(
              { _id: item.product },
              { $inc: { stock: item.quantity } },
              { session },
            )
            .exec();
        }

        await this.orderModel
          .updateOne(
            {
              _id: order._id,
              status: 'pending_payment',
            },
            {
              $set: { status: 'cancelled' },
            },
            { session },
          )
          .exec();
      });
    } finally {
      await session.endSession();
    }
  }

  async findMine(buyerId: string) {
    return this.orderModel
      .find({ buyer: new Types.ObjectId(buyerId) })
      .populate('store', 'name')
      .sort({ createdAt: -1 })
      .exec();
  }

  async findStoreOrders(storeId: string, ownerId: string) {
    if (!Types.ObjectId.isValid(storeId)) {
      throw new BadRequestException('Invalid store ID');
    }

    const store = await this.storeModel.findById(storeId).exec();

    if (!store) {
      throw new NotFoundException('Store not found');
    }

    if (store.owner.toString() !== ownerId) {
      throw new ForbiddenException(
        'Only the store owner can view its orders',
      );
    }

    return this.orderModel
      .find({ store: store._id })
      .populate('buyer', 'name email')
      .sort({ createdAt: -1 })
      .exec();
  }

  async fulfil(orderId: string, ownerId: string) {
    if (!Types.ObjectId.isValid(orderId)) {
      throw new BadRequestException('Invalid order ID');
    }

    const order = await this.orderModel
      .findById(orderId)
      .exec();

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    const store = await this.storeModel
      .findById(order.store)
      .exec();

    if (!store) {
      throw new NotFoundException('Store not found');
    }

    if (store.owner.toString() !== ownerId) {
      throw new ForbiddenException(
        'Only the store owner can fulfil this order',
      );
    }

    if (order.status !== 'paid') {
      throw new ConflictException(
        'Only paid orders can be fulfilled',
      );
    }

    const updatedOrder = await this.orderModel
      .findOneAndUpdate(
        {
          _id: order._id,
          status: 'paid',
        },
        {
          $set: {
            status: 'fulfilled',
            fulfilledAt: new Date(),
          },
        },
        { new: true },
      )
      .exec();

    if (!updatedOrder) {
      throw new ConflictException(
        'This order has already been processed',
      );
    }

    return updatedOrder;
  }
}