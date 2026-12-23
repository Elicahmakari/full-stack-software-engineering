
import { jest } from '@jest/globals';
import {
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import type { Connection } from 'mongoose';

import { OrdersService } from '../src/modules/marketplace/services/orders.service';

describe('OrdersService', () => {
  let service: OrdersService;
  let connection: any;
  let orderModel: any;
  let productModel: any;
  let storeModel: any;
  let usersService: any;
  let paystackService: any;

  const storeId = new Types.ObjectId();
  const buyerId = new Types.ObjectId();
  const productId = new Types.ObjectId();
  const orderId = new Types.ObjectId();

  const store = {
    _id: storeId,
    owner: new Types.ObjectId(),
  };

  const product = {
    _id: productId,
    title: 'SAMSUNG S21',
    priceCents: 2000000,
    stock: 5,
  };

  const createdOrder = {
    _id: orderId,
    buyer: buyerId,
    store: storeId,
    items: [
      {
        product: productId,
        title: 'SAMSUNG S21',
        unitPriceCents: 2000000,
        quantity: 1,
      },
    ],
    totalCents: 2000000,
    currency: 'KES',
    reference: 'MP-test-reference',
    status: 'pending_payment',
  };

  const dto = {
    storeId: storeId.toString(),
    items: [
      {
        productId: productId.toString(),
        quantity: 1,
      },
    ],
  };

  let sessions: any[];

  beforeEach(() => {
    sessions = [];

    connection = {
      startSession: jest.fn().mockImplementation(async () => {
        const session: any = {
          withTransaction: jest.fn().mockImplementation(
            async (callback: () => Promise<any>) => callback(),
          ),
          endSession: jest.fn().mockResolvedValue(undefined),
        };

        sessions.push(session);
        return session;
      }),
    };

    storeModel = {
      findById: jest.fn().mockReturnValue({
        session: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue(store),
        }),
      }),
    };

    productModel = {
      findOneAndUpdate: jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(product),
      }),

      updateOne: jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue({ modifiedCount: 1 }),
      }),
    };

    orderModel = {
      create: jest.fn().mockResolvedValue([createdOrder]),

      findOne: jest.fn().mockReturnValue({
        session: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue(createdOrder),
        }),
      }),

      updateOne: jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue({ modifiedCount: 1 }),
      }),
    };

    usersService = {
      findOne: jest.fn().mockResolvedValue({
        email: 'buyer@example.com',
      }),
    };

    paystackService = {
      initializeTransaction: jest.fn().mockResolvedValue({
        reference: 'MP-test-reference',
        authorizationUrl: 'https://paystack.test/checkout',
        accessCode: 'test-access-code',
      }),
    };

    service = new OrdersService(
      connection,
      orderModel,
      productModel,
      storeModel,
      usersService,
      paystackService,
    );
  });

  it('rejects an invalid store ID', async () => {
    await expect(
      service.checkout(
        { ...dto, storeId: 'invalid' },
        buyerId.toString(),
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(connection.startSession).not.toHaveBeenCalled();
  });

  it('rejects an invalid buyer ID', async () => {
    await expect(
      service.checkout(dto, 'invalid'),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(connection.startSession).not.toHaveBeenCalled();
  });

  it('reserves stock using an atomic conditional update', async () => {
    await service.checkout(dto, buyerId.toString());

    expect(productModel.findOneAndUpdate).toHaveBeenCalledWith(
      {
        _id: productId,
        store: storeId,
        active: true,
        stock: { $gte: 1 },
      },
      {
        $inc: { stock: -1 },
      },
      {
        new: true,
        session: sessions[0],
      },
    );
  });

  it('calculates the order total using the database product price', async () => {
    await service.checkout(dto, buyerId.toString());

    expect(orderModel.create).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          totalCents: 2000000,
          currency: 'KES',
          status: 'pending_payment',
          items: [
            expect.objectContaining({
              title: 'SAMSUNG S21',
              unitPriceCents: 2000000,
              quantity: 1,
            }),
          ],
        }),
      ],
      { session: sessions[0] },
    );
  });

  it('rejects checkout when product stock is insufficient', async () => {
    productModel.findOneAndUpdate.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });

    await expect(
      service.checkout(dto, buyerId.toString()),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(orderModel.create).not.toHaveBeenCalled();
    expect(paystackService.initializeTransaction).not.toHaveBeenCalled();
  });

  it('initializes Paystack with the server-calculated total', async () => {
    await service.checkout(dto, buyerId.toString());

    expect(paystackService.initializeTransaction).toHaveBeenCalledWith(
      'buyer@example.com',
      2000000,
      'MP-test-reference',
    );
  });

  it('restores reserved stock and cancels the order when Paystack initialization fails', async () => {
    paystackService.initializeTransaction.mockRejectedValue(
      new Error('Invalid Paystack key'),
    );

    await expect(
      service.checkout(dto, buyerId.toString()),
    ).rejects.toThrow('Invalid Paystack key');

    expect(connection.startSession).toHaveBeenCalledTimes(2);

    expect(productModel.updateOne).toHaveBeenCalledWith(
      { _id: productId },
      { $inc: { stock: 1 } },
      { session: sessions[1] },
    );

    expect(orderModel.updateOne).toHaveBeenCalledWith(
      {
        _id: orderId,
        status: 'pending_payment',
      },
      {
        $set: { status: 'cancelled' },
      },
      { session: sessions[1] },
    );

    expect(sessions[0].endSession).toHaveBeenCalled();
    expect(sessions[1].endSession).toHaveBeenCalled();
  });
});
