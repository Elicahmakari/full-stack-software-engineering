import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { CommunitiesModule } from '../../core/communities/communities.module';
import { UsersModule } from '../../core/users/users.module';
import { NotificationsModule } from '../../core/notifications/notifications.module';

import { Store, StoreSchema } from './schemas/store.schema';
import { Product, ProductSchema } from './schemas/product.schema';
import { Order, OrderSchema } from './schemas/order.schema';

import { MarketplaceController } from './marketplace.controller';

import { StoresService } from './services/stores.service';
import { ProductsService } from './services/products.service';
import { OrdersService } from './services/orders.service';

import { PaystackService } from './payments/paystack.service';
import { PaymentWebhookService } from './payments/payment-webhook.service';

import { OrderPaidListener } from './listeners/order-paid.listener';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Store.name, schema: StoreSchema },
      { name: Product.name, schema: ProductSchema },
      { name: Order.name, schema: OrderSchema },
    ]),
    CommunitiesModule,
    UsersModule,
    NotificationsModule,
  ],
  controllers: [MarketplaceController],
  providers: [
    StoresService,
    ProductsService,
    OrdersService,
    PaystackService,
    PaymentWebhookService,
    OrderPaidListener,
  ],
  exports: [
    StoresService,
    ProductsService,
    OrdersService,
  ],
})
export class MarketplaceModule {}