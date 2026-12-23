
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import {
  Notification,
  NotificationSchema,
} from './schemas/notification.schema';

import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';

import { MembershipJoinedListener } from './listeners/membership-joined.listener';
import { EventRsvpCreatedListener } from './listeners/event-rsvp-created.listener';
import { EventRsvpCancelledListener } from './listeners/event-rsvp-cancelled.listener';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: Notification.name,
        schema: NotificationSchema,
      },
    ]),
  ],
  controllers: [NotificationsController],
  providers: [
    NotificationsService,
    MembershipJoinedListener,
    EventRsvpCreatedListener,
    EventRsvpCancelledListener,
  ],
  exports: [NotificationsService],
})
export class NotificationsModule {}
