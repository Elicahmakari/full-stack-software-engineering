
export const eventsManifest = {
  id: "events",
  name: "Community Events",
  version: "1.0.0",

  events: [
    "event.created",
    "event.rsvp.created",
    "event.rsvp.cancelled",
    "event.cancelled",
  ],

  permissions: [
    "events:read",
    "events:create",
    "events:rsvp",
    "events:cancel",
  ],
} as const;
