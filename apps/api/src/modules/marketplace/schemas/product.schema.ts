
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type ProductDocument = HydratedDocument<Product>;

@Schema({ timestamps: true })
export class Product {
  @Prop({
    type: Types.ObjectId,
    ref: 'Store',
    required: true,
    index: true,
  })
  store!: Types.ObjectId;

  @Prop({
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 160,
  })
  title!: string;

  @Prop({
    required: true,
    trim: true,
    maxlength: 3000,
  })
  description!: string;

  @Prop({
    required: true,
    min: 1,
    validate: Number.isSafeInteger,
  })
  priceCents!: number;

  @Prop({
    required: true,
    min: 0,
    validate: Number.isSafeInteger,
  })
  stock!: number;

  @Prop({
    default: true,
    index: true,
  })
  active!: boolean;
}

export const ProductSchema = SchemaFactory.createForClass(Product);

ProductSchema.index({ store: 1, active: 1 });
ProductSchema.index({ title: 'text', description: 'text' });
