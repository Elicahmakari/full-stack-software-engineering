
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type EventDocument = HydratedDocument<Event>;

@Schema({ timestamps: true })
export class Event {
  @Prop({ required: true, trim: true })
  title!: string;

  @Prop({ required: true, trim: true })
  description!: string;

  @Prop({ required: true, trim: true, index: true })
  venue!: string;

  @Prop({
    type: Types.ObjectId,
    ref: 'Community',
    required: true,
    index: true,
  })
  communityId!: Types.ObjectId;

  @Prop({ required: true, type: Date, index: true })
  startsAt!: Date;

  @Prop({ required: true, type: Date })
  endsAt!: Date;

  @Prop({ required: true, min: 1 })
  capacity!: number;

  @Prop({ default: 0, min: 0 })
  rsvpCount!: number;

  @Prop({
    type: [{ type: Types.ObjectId, ref: 'User' }],
    default: [],
  })
  attendees!: Types.ObjectId[];

  @Prop({
    type: Types.ObjectId,
    ref: 'User',
    required: true,
  })
  createdBy!: Types.ObjectId;

  @Prop({ default: false, index: true })
  cancelled!: boolean;
}

export const EventSchema = SchemaFactory.createForClass(Event);

EventSchema.index({ venue: 1, startsAt: 1, endsAt: 1 });
EventSchema.index({ communityId: 1, startsAt: 1 });
