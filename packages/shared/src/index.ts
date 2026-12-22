
export interface NotificationDto {
  _id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  readAt?: string | null;
  data: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface EventDto {
  _id: string;
  title: string;
  description: string;
  venue: string;
  communityId: string;
  startsAt: string;
  endsAt: string;
  capacity: number;
  rsvpCount: number;
  attendees: string[];
  createdBy: string;
  cancelled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateEventDto {
  title: string;
  description: string;
  venue: string;
  communityId: string;
  startsAt: string;
  endsAt: string;
  capacity: number;
}
