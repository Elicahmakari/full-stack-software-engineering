
export const PLATFORM_EVENTS = {
  MEMBERSHIP_JOINED: 'membership.joined',
  EVENT_CREATED: 'event.created',
  EVENT_RSVP_CREATED: 'event.rsvp.created',
  EVENT_RSVP_CANCELLED: 'event.rsvp.cancelled',
  EVENT_CANCELLED: 'event.cancelled',
} as const;

export interface MembershipJoinedPayload {
  communityId: string;
  communityName: string;
  userId: string;
  displayName: string;
}

export interface EventCreatedPayload {
  eventId: string;
  title: string;
  communityId: string;
  createdBy: string;
}

export interface EventRsvpCreatedPayload {
  eventId: string;
  title: string;
  userId: string;
  displayName: string;
  creatorId: string;
}

export interface EventRsvpCancelledPayload {
  eventId: string;
  userId: string;
  creatorId: string;
  title: string;
}

export interface EventCancelledPayload {
  eventId: string;
  title: string;
  actorId: string;
}
