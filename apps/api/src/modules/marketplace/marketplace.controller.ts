import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import type { RawBodyRequest } from '@nestjs/common';

import { Public } from '../../common/decorators/public.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

import { StoresService } from './services/stores.service';
import { ProductsService } from './services/products.service';
import { OrdersService } from './services/orders.service';

import { PaystackService } from './payments/paystack.service';
import { PaymentWebhookService } from './payments/payment-webhook.service';

import { CreateStoreDto } from './dto/create-store.dto';
import { UpdateStoreDto } from './dto/update-store.dto';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { CreateOrderDto } from './dto/create-order.dto';

interface AuthenticatedUser {
  id: string;
}

@Controller('marketplace')
export class MarketplaceController {
  constructor(
    private readonly storesService: StoresService,
    private readonly productsService: ProductsService,
    private readonly ordersService: OrdersService,
    private readonly paystackService: PaystackService,
    private readonly paymentWebhookService: PaymentWebhookService,
  ) {}

  // STORES

  @Post('stores')
  createStore(
    @Body() dto: CreateStoreDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.storesService.create(dto, user.id);
  }

  @Get('stores')
  findStores() {
    return this.storesService.findAll();
  }

  @Get('stores/mine')
  findMyStores(@CurrentUser() user: AuthenticatedUser) {
    return this.storesService.findMine(user.id);
  }

  @Get('stores/:id')
  findStore(@Param('id') id: string) {
    return this.storesService.findOne(id);
  }

  @Patch('stores/:id')
  updateStore(
    @Param('id') id: string,
    @Body() dto: UpdateStoreDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.storesService.update(id, dto, user.id);
  }

  @Delete('stores/:id')
  deleteStore(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.storesService.remove(id, user.id);
  }

  // PRODUCTS

  @Public()
  @Get('products')
  findProducts(@Query('search') search?: string) {
    return this.productsService.findAll(search);
  }

  @Get('stores/:id/products/mine')
  findMyProducts(
    @Param('id') storeId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.productsService.findMine(storeId, user.id);
  }

  @Get('stores/:id/products')
  findStoreProducts(@Param('id') storeId: string) {
    return this.productsService.findByStore(storeId);
  }

  @Post('stores/:id/products')
  createProduct(
    @Param('id') storeId: string,
    @Body() dto: CreateProductDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.productsService.create(storeId, dto, user.id);
  }

  @Patch('products/:id')
  updateProduct(
    @Param('id') productId: string,
    @Body() dto: UpdateProductDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.productsService.update(productId, dto, user.id);
  }

  @Delete('products/:id')
  deleteProduct(
    @Param('id') productId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.productsService.remove(productId, user.id);
  }

  // ORDERS

  @Post('orders')
  checkout(
    @Body() dto: CreateOrderDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ordersService.checkout(dto, user.id);
  }

  @Get('orders/mine')
  findMyOrders(@CurrentUser() user: AuthenticatedUser) {
    return this.ordersService.findMine(user.id);
  }

  @Get('stores/:id/orders')
  findStoreOrders(
    @Param('id') storeId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ordersService.findStoreOrders(storeId, user.id);
  }

  @Post('orders/:id/fulfil')
  fulfilOrder(
    @Param('id') orderId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ordersService.fulfil(orderId, user.id);
  }

  // PAYSTACK WEBHOOK

  @Public()
  @Post('payments/webhook')
  async paymentWebhook(
    @Req() request: RawBodyRequest<Request>,
    @Headers('x-paystack-signature') signature: string,
    @Body() event: Record<string, any>,
  ) {
    const secretKey = this.paystackService.getSecretKey();

    if (!request.rawBody) {
      throw new UnauthorizedException(
        'Webhook raw body is unavailable',
      );
    }

    return this.paymentWebhookService.handleWebhook(
      request.rawBody,
      signature,
      secretKey,
      event,
    );
  }
}