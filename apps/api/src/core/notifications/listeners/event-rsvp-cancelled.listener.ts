import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { NotificationsService } from '../notifications.service';
import { PLATFORM_EVENTS } from '../../events/catalogue';

@Injectable()
export class EventRsvpCancelledListener {
  constructor(
    private readonly notificationsService: NotificationsService,
  ) {}

  @OnEvent(PLATFORM_EVENTS.EVENT_RSVP_CANCELLED)
  async handleEventRsvpCancelled(payload: {
    eventId: string;
    userId: string;
    creatorId: string;
    title: string;
  }) {
    if (payload.creatorId === payload.userId) {
      return;
    }

    await this.notificationsService.notify(
      payload.creatorId,
      'event.rsvp.cancelled',
      'Event RSVP cancelled',
      `A participant has cancelled their RSVP for ${payload.title}.`,
      {
        eventId: payload.eventId,
        title: payload.title,
        attendeeId: payload.userId,
      },
    );
  }
}