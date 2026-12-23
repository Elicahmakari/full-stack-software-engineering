
import { PLATFORM_EVENTS } from '../../core/events/catalogue';

export const eventsManifest = {
  id: 'events',
  name: 'Events',
  version: '1.0.0',

  events: [
    PLATFORM_EVENTS.EVENT_CREATED,
    PLATFORM_EVENTS.EVENT_RSVP_CREATED,
    PLATFORM_EVENTS.EVENT_RSVP_CANCELLED,
    PLATFORM_EVENTS.EVENT_CANCELLED,
  ],

  permissions: [
    'events:read',
    'events:create',
    'events:rsvp',
    'events:cancel',
  ],
} as const;
