
export interface NotificationDto {
  _id: string;
  type: string;
  message: string;
  link?: string;
  read: boolean;
  createdAt: string;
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
