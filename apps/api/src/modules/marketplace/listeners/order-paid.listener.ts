import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

import { NotificationsService } from '../../../core/notifications/notifications.service';

interface OrderPaidEvent {
  orderId: string;
  buyerId: string;
  storeOwnerId: string;
  totalCents: number;
}

@Injectable()
export class OrderPaidListener {
  constructor(
    private readonly notificationsService: NotificationsService,
  ) {}

  @OnEvent('order.paid')
  async handleOrderPaid(event: OrderPaidEvent) {
    const amount = (event.totalCents / 100).toFixed(2);

    await Promise.all([
      this.notificationsService.notify(
        event.buyerId,
        'order_paid',
        'Payment successful',
        `Your payment of KES ${amount} was successful.`,
        { orderId: event.orderId },
      ),

      this.notificationsService.notify(
        event.storeOwnerId,
        'order_received',
        'New paid order',
        `You received a new order worth KES ${amount}.`,
        { orderId: event.orderId },
      ),
    ]);
  }
}