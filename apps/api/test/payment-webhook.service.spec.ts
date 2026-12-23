
import { jest } from '@jest/globals';
import { UnauthorizedException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { createHmac } from 'node:crypto';

import { PaymentWebhookService } from '../src/modules/marketplace/payments/payment-webhook.service';

describe('PaymentWebhookService', () => {
  const secret = 'test_paystack_secret';

  let service: PaymentWebhookService;
  let orderModel: any;
  let storeModel: any;
  let eventEmitter: any;

  const order = {
    _id: { toString: () => 'order123' },
    buyer: { toString: () => 'buyer123' },
    store: 'store123',
    totalCents: 2000000,
  };

  const store = {
    owner: { toString: () => 'seller123' },
  };

  const rawBody = Buffer.from('{"event":"charge.success"}');

  const sign = (body: Buffer) =>
    createHmac('sha512', secret).update(body).digest('hex');

  const event = {
    event: 'charge.success',
    data: {
      reference: 'MP-test-reference',
      status: 'success',
      amount: 2000000,
      currency: 'KES',
    },
  };

  beforeEach(() => {
    orderModel = {
      findOneAndUpdate: jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(order),
      }),
    };

    storeModel = {
      findById: jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(store),
      }),
    };

    eventEmitter = {
      emit: jest.fn(),
    };

    service = new PaymentWebhookService(
      orderModel,
      storeModel,
      eventEmitter as EventEmitter2,
    );
  });

  it('accepts a valid Paystack signature', () => {
    expect(service.verifySignature(rawBody, sign(rawBody), secret))
      .toBe(true);
  });

  it('rejects an invalid Paystack signature', () => {
    expect(service.verifySignature(rawBody, 'invalid-signature', secret))
      .toBe(false);
  });

  it('rejects a missing raw request body', () => {
    expect(service.verifySignature(undefined, sign(rawBody), secret))
      .toBe(false);
  });

  it('rejects a webhook with an invalid signature', async () => {
    await expect(
      service.handleWebhook(rawBody, 'a'.repeat(128), secret, event),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    expect(orderModel.findOneAndUpdate).not.toHaveBeenCalled();
    expect(eventEmitter.emit).not.toHaveBeenCalled();
  });

  it('does not process an incorrect payment amount', async () => {
    orderModel.findOneAndUpdate.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });

    const wrongAmountEvent = {
      ...event,
      data: { ...event.data, amount: 1000000 },
    };

    const result = await service.handleWebhook(
      rawBody,
      sign(rawBody),
      secret,
      wrongAmountEvent,
    );

    expect(result.processed).toBe(false);

    expect(orderModel.findOneAndUpdate).toHaveBeenCalledWith(
      {
        reference: 'MP-test-reference',
        status: 'pending_payment',
        totalCents: 1000000,
        currency: 'KES',
      },
      expect.any(Object),
      { new: true },
    );

    expect(eventEmitter.emit).not.toHaveBeenCalled();
  });

  it('does not process an unsupported currency', async () => {
    const wrongCurrencyEvent = {
      ...event,
      data: { ...event.data, currency: 'USD' },
    };

    const result = await service.handleWebhook(
      rawBody,
      sign(rawBody),
      secret,
      wrongCurrencyEvent,
    );

    expect(result.processed).toBe(false);
    expect(orderModel.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('marks a valid payment as paid and emits one event', async () => {
    const result = await service.handleWebhook(
      rawBody,
      sign(rawBody),
      secret,
      event,
    );

    expect(result.processed).toBe(true);

    expect(orderModel.findOneAndUpdate).toHaveBeenCalledWith(
      {
        reference: 'MP-test-reference',
        status: 'pending_payment',
        totalCents: 2000000,
        currency: 'KES',
      },
      expect.objectContaining({
        $set: expect.objectContaining({
          status: 'paid',
        }),
      }),
      { new: true },
    );

    expect(eventEmitter.emit).toHaveBeenCalledTimes(1);

    expect(eventEmitter.emit).toHaveBeenCalledWith(
      'order.paid',
      {
        orderId: 'order123',
        buyerId: 'buyer123',
        storeOwnerId: 'seller123',
        totalCents: 2000000,
      },
    );
  });

  it('does not emit another event for a duplicate webhook', async () => {
    orderModel.findOneAndUpdate.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });

    const result = await service.handleWebhook(
      rawBody,
      sign(rawBody),
      secret,
      event,
    );

    expect(result.processed).toBe(false);
    expect(eventEmitter.emit).not.toHaveBeenCalled();
  });
});
