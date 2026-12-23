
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

export interface StoreDto {
  _id: string;
  owner: string;
  community: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductDto {
  _id: string;
  store: string | {
    _id: string;
    name?: string;
  };
  title: string;
  description: string;
  priceCents: number;
  stock: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItemDto {
  product: string;
  title: string;
  unitPriceCents: number;
  quantity: number;
}

export interface OrderDto {
  _id: string;
  buyer: string;
  store: string;
  items: OrderItemDto[];
  totalCents: number;
  currency: string;
  reference: string;
  status: "pending_payment" | "paid" | "fulfilled" | "cancelled";
  paidAt?: string | null;
  fulfilledAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateStoreDto {
  community: string;
  name: string;
}

export interface CreateProductDto {
  title: string;
  description: string;
  priceCents: number;
  stock: number;
}

export interface CreateOrderDto {
  storeId: string;
  items: {
    productId: string;
    quantity: number;
  }[];
}
