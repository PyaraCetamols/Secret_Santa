export type DesignDirection = 'atelier' | 'workshop' | 'storybook';

export type EventStatus =
  | 'DRAFT'
  | 'REGISTRATION_OPEN'
  | 'DRAW_COMPLETED'
  | 'EXCHANGE_COMPLETED';

export type User = {
  id: string;
  name: string;
  email: string;
  city?: string;
  avatarUrl?: string;
};

export type Event = {
  id: string;
  name: string;
  description?: string;
  organiserId: string;
  organiserName?: string;
  organiserAvatarUrl?: string;
  budget: number;
  budgetMin?: number;
  currency: string;
  location?: string;
  exchangeDate: string;
  registrationDeadline: string;
  registrationClosed?: boolean;
  status: EventStatus;
  participantCount: number;
  inviteCode?: string;
  drawVersion?: number;
  createdAt: string;
};

export type EventInvitePreview = {
  eventId: string;
  name: string;
  description?: string;
  organiserName: string;
  organiserAvatarUrl?: string;
  budget: number;
  budgetMin?: number;
  currency: string;
  location?: string;
  exchangeDate: string;
  registrationDeadline: string;
  status: EventStatus;
  registrationClosed?: boolean;
  participantCount: number;
  inviteCode: string;
  alreadyJoined: boolean;
  isExpired: boolean;
  drawCompleted: boolean;
};

export type Participant = {
  id: string;
  userId: string;
  name: string;
  city?: string;
  avatarUrl?: string;
  role: 'ORGANISER' | 'PARTICIPANT';
  status: 'ACTIVE' | 'WITHDRAWN';
  joinedAt: string;
};

export type Restriction = {
  id: string;
  eventId: string;
  blockerUserId: string;
  blockedUserId: string;
  blockedUserName?: string;
  createdAt: string;
};

export type WishlistPriority = 'LOW' | 'MEDIUM' | 'HIGH';

export type WishlistItem = {
  id: string;
  name: string;
  description?: string;
  productUrl?: string;
  imageUrl?: string;
  estimatedPrice?: number;
  priority: WishlistPriority;
  order?: number;
};

export type WishlistItemInput = {
  name: string;
  description?: string;
  productUrl?: string;
  imageUrl?: string;
  estimatedPrice?: number;
  priority?: WishlistPriority;
};

export type Wishlist = {
  id: string;
  eventId: string;
  ownerId: string;
  ownerName?: string;
  items: WishlistItem[];
  updatedAt: string;
};

/**
 * STRICT PRIVACY: Only returns the authenticated participant's single assigned recipient.
 * Never exposes any other giver->recipient mappings.
 */
export type MyAssignment = {
  eventId: string;
  eventName: string;
  drawVersion: number;
  assignmentUpdated?: boolean;
  budget: number;
  budgetMin?: number;
  currency: string;
  exchangeDate: string;
  registrationDeadline: string;
  recipient: {
    id: string;
    name: string;
    city?: string;
    email?: string;
    avatarUrl?: string;
  };
};

export type DrawReadiness = {
  canStartDraw: boolean;
  participantCount: number;
  minimumParticipants: number;
  registrationClosed: boolean;
  hasAlreadyDrawn: boolean;
  issues: string[];
};

export type DrawStatus = {
  eventId: string;
  status: EventStatus;
  drawVersion: number;
  hasAssignmentForCurrentUser: boolean;
  assignmentUpdated?: boolean;
  readiness: DrawReadiness;
};

export type DrawResult = {
  success: boolean;
  eventId: string;
  drawVersion: number;
  message: string;
  errorCode?: 'INSUFFICIENT_PARTICIPANTS' | 'REGISTRATION_OPEN' | 'IMPOSSIBLE_MATCHING' | 'UNAUTHORIZED' | 'ALREADY_DRAWN';
};

export type WithdrawalResult = {
  success: boolean;
  repairedAssignments: boolean;
  message: string;
};

export type ActivityItem = {
  id: string;
  eventId: string;
  type:
    | 'EVENT_CREATED'
    | 'REGISTRATION_OPENED'
    | 'REGISTRATION_CLOSED'
    | 'PARTICIPANT_JOINED'
    | 'PARTICIPANT_WITHDREW'
    | 'WISHLIST_UPDATED'
    | 'DRAW_COMPLETED'
    | 'ASSIGNMENT_UPDATED'
    | 'EVENT_UPDATED';
  title: string;
  detail: string;
  createdAt: string;
};

export type Notification = {
  id: string;
  eventId?: string;
  type: 'INVITE' | 'DRAW' | 'ASSIGNMENT_UPDATE' | 'REMINDER' | 'WITHDRAWAL';
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
};

export type LoginData = {
  email: string;
  password: string;
};

export type SignupData = {
  name: string;
  email: string;
  password: string;
  city?: string;
};

export type CreateEventData = {
  name: string;
  description?: string;
  budget: number;
  budgetMin?: number;
  currency: string;
  location?: string;
  exchangeDate: string;
  registrationDeadline: string;
  openRegistrationImmediately?: boolean;
};

export type UpdateEventData = {
  name?: string;
  description?: string;
  budget?: number;
  budgetMin?: number;
  currency?: string;
  location?: string;
  exchangeDate?: string;
  registrationDeadline?: string;
  status?: EventStatus;
  registrationClosed?: boolean;
};
