
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type NotificationDocument = HydratedDocument<Notification>;

@Schema({ timestamps: true })
export class Notification {
  @Prop({
    type: Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  })
  userId: Types.ObjectId;

  @Prop({
    required: true,
    trim: true,
  })
  type: string;

  @Prop({
    required: true,
    trim: true,
  })
  title: string;

  @Prop({
    required: true,
    trim: true,
  })
  message: string;

  @Prop({
    default: false,
    index: true,
  })
  isRead: boolean;

  @Prop({
    type: Date,
    default: null,
  })
  readAt: Date | null;

  @Prop({
    type: Object,
    default: {},
  })
  data: Record<string, unknown>;
}

export const NotificationSchema =
  SchemaFactory.createForClass(Notification);
