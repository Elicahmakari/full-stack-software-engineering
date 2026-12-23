import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Model, Types } from 'mongoose';
import {
  createHmac,
  timingSafeEqual,
} from 'node:crypto';

import { Order, OrderDocument } from '../schemas/order.schema';
import { Store, StoreDocument } from '../schemas/store.schema';

interface PaystackWebhookEvent {
  event?: string;
  data?: {
    reference?: string;
    status?: string;
    amount?: number;
    currency?: string;
  };
}

@Injectable()
export class PaymentWebhookService {
  constructor(
    @InjectModel(Order.name)
    private readonly orderModel: Model<OrderDocument>,

    @InjectModel(Store.name)
    private readonly storeModel: Model<StoreDocument>,

    private readonly eventEmitter: EventEmitter2,
  ) {}

  verifySignature(
    rawBody: Buffer | undefined,
    signature: string | undefined,
    secretKey: string,
  ): boolean {
    if (
      !rawBody ||
      !Buffer.isBuffer(rawBody) ||
      !signature ||
      !/^[a-f0-9]{128}$/i.test(signature)
    ) {
      return false;
    }

    const expected = createHmac('sha512', secretKey)
      .update(rawBody)
      .digest();

    const received = Buffer.from(signature, 'hex');

    return (
      received.length === expected.length &&
      timingSafeEqual(received, expected)
    );
  }

  async handleWebhook(
    rawBody: Buffer | undefined,
    signature: string | undefined,
    secretKey: string,
    event: PaystackWebhookEvent,
  ) {
    if (!this.verifySignature(rawBody, signature, secretKey)) {
      throw new UnauthorizedException(
        'Invalid Paystack webhook signature',
      );
    }

    if (
      event.event !== 'charge.success' ||
      event.data?.status !== 'success'
    ) {
      return { received: true, processed: false };
    }

    const reference = event.data.reference;
    const amount = event.data.amount;
    const currency = event.data.currency;

    if (
      !reference ||
      !Number.isSafeInteger(amount) ||
      amount! < 1 ||
      currency !== 'KES'
    ) {
      return { received: true, processed: false };
    }

    const order = await this.orderModel.findOneAndUpdate(
      {
        reference,
        status: 'pending_payment',
        totalCents: amount,
        currency,
      },
      {
        $set: {
          status: 'paid',
          paidAt: new Date(),
        },
      },
      { new: true },
    ).exec();

    // A duplicate webhook, wrong amount, wrong currency,
    // or unknown reference cannot emit another paid event.
    if (!order) {
      return { received: true, processed: false };
    }

    const store = await this.storeModel
      .findById(order.store)
      .exec();

    if (store) {
      this.eventEmitter.emit('order.paid', {
        orderId: order._id.toString(),
        buyerId: order.buyer.toString(),
        storeOwnerId: store.owner.toString(),
        totalCents: order.totalCents,
      });
    }

    return { received: true, processed: true };
  }
}