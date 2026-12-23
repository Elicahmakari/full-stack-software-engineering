import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { NotificationsService } from '../notifications.service';
import { PLATFORM_EVENTS } from '../../events/catalogue';

@Injectable()
export class EventRsvpCreatedListener {
  constructor(
    private readonly notificationsService: NotificationsService,
  ) {}

  @OnEvent(PLATFORM_EVENTS.EVENT_RSVP_CREATED)
  async handleEventRsvpCreated(payload: {
    eventId: string;
    title: string;
    userId: string;
    displayName: string;
    creatorId: string;
  }) {
    if (payload.creatorId === payload.userId) {
      return;
    }

    await this.notificationsService.notify(
      payload.creatorId,
      'event.rsvp.created',
      'New event RSVP',
      `${payload.displayName} has RSVP'd to ${payload.title}.`,
      {
        eventId: payload.eventId,
        title: payload.title,
        attendeeId: payload.userId,
      },
    );
  }
}