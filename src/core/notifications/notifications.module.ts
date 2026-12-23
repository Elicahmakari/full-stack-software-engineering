
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { MembershipJoinedListener } from './listeners/membership-joined.listener';

import {
  Notification,
  NotificationSchema,
} from './schemas/notification.schema';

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
  ],
  exports: [NotificationsService],
})
export class NotificationsModule {}
