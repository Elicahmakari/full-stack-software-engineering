
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type OrderDocument = HydratedDocument<Order>;

@Schema({ _id: false })
export class OrderItem {
  @Prop({
    type: Types.ObjectId,
    ref: 'Product',
    required: true,
  })
  product!: Types.ObjectId;

  @Prop({
    required: true,
    trim: true,
  })
  title!: string;

  @Prop({
    required: true,
    min: 1,
    validate: Number.isSafeInteger,
  })
  unitPriceCents!: number;

  @Prop({
    required: true,
    min: 1,
    validate: Number.isSafeInteger,
  })
  quantity!: number;
}

export const OrderItemSchema = SchemaFactory.createForClass(OrderItem);

@Schema({ timestamps: true })
export class Order {
  @Prop({
    type: Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  })
  buyer!: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'Store',
    required: true,
    index: true,
  })
  store!: Types.ObjectId;

  @Prop({
    type: [OrderItemSchema],
    required: true,
  })
  items!: OrderItem[];

  @Prop({
    required: true,
    min: 1,
    validate: Number.isSafeInteger,
  })
  totalCents!: number;

  @Prop({
    required: true,
    default: 'KES',
    uppercase: true,
  })
  currency!: string;

  @Prop({
    required: true,
    unique: true,
    index: true,
  })
  reference!: string;

  @Prop({
    required: true,
    enum: ['pending_payment', 'paid', 'fulfilled', 'cancelled'],
    default: 'pending_payment',
    index: true,
  })
  status!: string;

  @Prop({
    type: Date,
    default: null,
  })
  paidAt!: Date | null;

  @Prop({
    type: Date,
    default: null,
  })
  fulfilledAt!: Date | null;
}

export const OrderSchema = SchemaFactory.createForClass(Order);

OrderSchema.index({ buyer: 1, createdAt: -1 });
OrderSchema.index({ store: 1, createdAt: -1 });
