
import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Model, Types } from 'mongoose';

import {
  Event,
  EventDocument,
} from './schemas/event.schema';

import { CreateEventDto } from './dto/create-event.dto';

import { CommunitiesService } from '../../core/communities/communities.service';
import { UsersService } from '../../core/users/users.service';
import { AuditService } from '../../core/audit/audit.service';
import { PLATFORM_EVENTS } from '../../core/events/catalogue';

@Injectable()
export class EventsService {
  constructor(
    @InjectModel(Event.name)
    private readonly eventModel: Model<EventDocument>,

    private readonly communitiesService: CommunitiesService,
    private readonly usersService: UsersService,
    private readonly auditService: AuditService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async create(dto: CreateEventDto, userId: string) {
    if (!Types.ObjectId.isValid(userId)) {
      throw new BadRequestException('Invalid user ID');
    }

    if (!Types.ObjectId.isValid(dto.communityId)) {
      throw new BadRequestException('Invalid community ID');
    }

    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);

    if (
      Number.isNaN(startsAt.getTime()) ||
      Number.isNaN(endsAt.getTime()) ||
      startsAt >= endsAt
    ) {
      throw new BadRequestException(
        'Event end time must be after its start time',
      );
    }

    const isMember = await this.communitiesService.isMember(
      dto.communityId,
      userId,
    );

    if (!isMember) {
      throw new ForbiddenException(
        'You must belong to the community to create an event',
      );
    }

    const venue = dto.venue.trim();

    // Prevent overlapping bookings at the same venue.
    const venueClash = await this.eventModel.exists({
      venue,
      cancelled: false,
      startsAt: { $lt: endsAt },
      endsAt: { $gt: startsAt },
    });

    if (venueClash) {
      throw new ConflictException(
        'This venue is already booked during the selected time',
      );
    }

    const event = await this.eventModel.create({
      ...dto,
      venue,
      startsAt,
      endsAt,
      createdBy: new Types.ObjectId(userId),
    });

    this.eventEmitter.emit(
      PLATFORM_EVENTS.EVENT_CREATED,
      {
        eventId: event._id.toString(),
        title: event.title,
        communityId: event.communityId.toString(),
        createdBy: userId,
      },
    );

    return event;
  }

  async findAll() {
    return this.eventModel
      .find({ cancelled: false })
      .sort({ startsAt: 1 })
      .exec();
  }

  async findOne(eventId: string) {
    if (!Types.ObjectId.isValid(eventId)) {
      throw new BadRequestException('Invalid event ID');
    }

    const event = await this.eventModel
      .findById(eventId)
      .exec();

    if (!event || event.cancelled) {
      throw new NotFoundException('Event not found');
    }

    return event;
  }

  async rsvp(eventId: string, userId: string) {
    if (
      !Types.ObjectId.isValid(eventId) ||
      !Types.ObjectId.isValid(userId)
    ) {
      throw new BadRequestException(
        'Invalid event or user ID',
      );
    }

    const event = await this.findOne(eventId);

    const isMember = await this.communitiesService.isMember(
      event.communityId.toString(),
      userId,
    );

    if (!isMember) {
      throw new ForbiddenException(
        'You must belong to the community to RSVP',
      );
    }

    // Retrieve the real attendee name for notifications.
    const attendee = await this.usersService.findOne(userId);

    const userObjectId = new Types.ObjectId(userId);

    // Atomic update prevents duplicate and over-capacity RSVPs.
    const updatedEvent = await this.eventModel.findOneAndUpdate(
      {
        _id: new Types.ObjectId(eventId),
        cancelled: false,
        attendees: { $ne: userObjectId },
        $expr: {
          $lt: ['$rsvpCount', '$capacity'],
        },
      },
      {
        $inc: { rsvpCount: 1 },
        $addToSet: { attendees: userObjectId },
      },
      { new: true },
    );

    if (!updatedEvent) {
      const latestEvent = await this.eventModel
        .findById(eventId)
        .exec();

      if (!latestEvent || latestEvent.cancelled) {
        throw new NotFoundException('Event not found');
      }

      if (
        latestEvent.attendees.some(
          (id) => id.toString() === userId,
        )
      ) {
        throw new ConflictException(
          'You have already RSVP\'d to this event',
        );
      }

      throw new ConflictException(
        'This event has reached its capacity',
      );
    }

    // Notify the event creator through the shared event system.
    this.eventEmitter.emit(
      PLATFORM_EVENTS.EVENT_RSVP_CREATED,
      {
        eventId: updatedEvent._id.toString(),
        title: updatedEvent.title,
        userId,
        displayName: attendee.name,
        creatorId: updatedEvent.createdBy.toString(),
      },
    );

    return updatedEvent;
  }

  async cancelRsvp(eventId: string, userId: string) {
    if (
      !Types.ObjectId.isValid(eventId) ||
      !Types.ObjectId.isValid(userId)
    ) {
      throw new BadRequestException(
        'Invalid event or user ID',
      );
    }

    const userObjectId = new Types.ObjectId(userId);

    const updatedEvent = await this.eventModel.findOneAndUpdate(
      {
        _id: new Types.ObjectId(eventId),
        cancelled: false,
        attendees: userObjectId,
      },
      {
        $pull: { attendees: userObjectId },
        $inc: { rsvpCount: -1 },
      },
      { new: true },
    );

    if (!updatedEvent) {
      const event = await this.findOne(eventId);

      if (
        !event.attendees.some(
          (id) => id.toString() === userId,
        )
      ) {
        throw new NotFoundException(
          'You do not have an RSVP for this event',
        );
      }

      throw new ConflictException(
        'Unable to cancel your RSVP',
      );
    }

    this.eventEmitter.emit(
      PLATFORM_EVENTS.EVENT_RSVP_CANCELLED,
      {
        eventId: updatedEvent._id.toString(),
        userId,
        creatorId: updatedEvent.createdBy.toString(),
        title: updatedEvent.title,
      },
    );

    return updatedEvent;
  }

  async cancelEvent(eventId: string, userId: string) {
    if (
      !Types.ObjectId.isValid(eventId) ||
      !Types.ObjectId.isValid(userId)
    ) {
      throw new BadRequestException(
        'Invalid event or user ID',
      );
    }

    const event = await this.findOne(eventId);

    const isCommunityAdmin =
      await this.communitiesService.isAdmin(
        event.communityId.toString(),
        userId,
      );

    if (
      event.createdBy.toString() !== userId &&
      !isCommunityAdmin
    ) {
      throw new ForbiddenException(
        'Only the event creator or a community admin can cancel this event',
      );
    }

    event.cancelled = true;
    await event.save();

    await this.auditService.record(
      userId,
      'event.cancelled',
      eventId,
      {
        title: event.title,
        communityId: event.communityId.toString(),
      },
    );

    this.eventEmitter.emit(
      PLATFORM_EVENTS.EVENT_CANCELLED,
      {
        eventId: event._id.toString(),
        title: event.title,
        actorId: userId,
      },
    );

    return event;
  }
}
