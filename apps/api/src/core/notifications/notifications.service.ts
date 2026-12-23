
import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import {
  Notification,
  NotificationDocument,
} from './schemas/notification.schema';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectModel(Notification.name)
    private readonly notificationModel: Model<NotificationDocument>,
  ) {}

  // Create and send a notification to a user.
  async notify(
    userId: string,
    type: string,
    title: string,
    message: string,
    data: Record<string, unknown> = {},
  ) {
    if (!Types.ObjectId.isValid(userId)) {
      throw new NotFoundException('User not found');
    }

    return this.notificationModel.create({
      userId: new Types.ObjectId(userId),
      type,
      title,
      message,
      data,
    });
  }

  // Get all notifications belonging to a user.
  async findAllForUser(userId: string) {
    return this.notificationModel
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .exec();
  }

  // Get the number of unread notifications.
  async countUnread(userId: string) {
    return this.notificationModel.countDocuments({
      userId: new Types.ObjectId(userId),
      isRead: false,
    });
  }

  // Mark one notification as read.
  async markAsRead(notificationId: string, userId: string) {
    if (
      !Types.ObjectId.isValid(notificationId) ||
      !Types.ObjectId.isValid(userId)
    ) {
      throw new NotFoundException('Notification not found');
    }

    const notification = await this.notificationModel.findOneAndUpdate(
      {
        _id: new Types.ObjectId(notificationId),
        userId: new Types.ObjectId(userId),
      },
      {
        $set: {
          isRead: true,
          readAt: new Date(),
        },
      },
      { new: true },
    );

    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    return notification;
  }

  // Mark all notifications as read.
  async markAllAsRead(userId: string) {
    return this.notificationModel.updateMany(
      {
        userId: new Types.ObjectId(userId),
        isRead: false,
      },
      {
        $set: {
          isRead: true,
          readAt: new Date(),
        },
      },
    );
  }
}
