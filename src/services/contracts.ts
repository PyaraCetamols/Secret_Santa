import type {
  ActivityItem,
  CreateEventData,
  DrawResult,
  DrawStatus,
  Event,
  EventInvitePreview,
  MyAssignment,
  Notification,
  Participant,
  Restriction,
  SignupData,
  UpdateEventData,
  User,
  Wishlist,
  WishlistItem,
  WishlistItemInput,
  WithdrawalResult,
} from '../types';

export interface AuthService {
  login(email: string, password: string): Promise<User>;
  signup(data: SignupData): Promise<User>;
  logout(): Promise<void>;
  getCurrentUser(): Promise<User | null>;
  requestPasswordReset(email: string): Promise<{ message: string }>;
  confirmPasswordReset(email: string, code: string, newPassword: string): Promise<void>;
  switchDemoUser?(userId: string): Promise<User>;
  listDemoUsers?(): Promise<User[]>;
}

export interface EventService {
  getEvents(): Promise<Event[]>;
  getEvent(eventId: string): Promise<Event>;
  createEvent(data: CreateEventData): Promise<Event>;
  updateEvent(eventId: string, data: UpdateEventData): Promise<Event>;
  previewInvite(inviteCode: string): Promise<EventInvitePreview>;
  joinEvent(inviteCode: string): Promise<Event>;
  getActivityLog(eventId: string): Promise<ActivityItem[]>;
}

export interface ParticipantService {
  getParticipants(eventId: string): Promise<Participant[]>;
  inviteDemoParticipant(eventId: string, name: string, city?: string): Promise<Participant>;
  removeParticipant(eventId: string, participantId: string): Promise<void>;
  withdrawFromEvent(eventId: string): Promise<WithdrawalResult>;
}

export interface RestrictionService {
  getMyRestrictions(eventId: string): Promise<Restriction[]>;
  addRestriction(eventId: string, blockedUserId: string): Promise<Restriction>;
  removeRestriction(eventId: string, restrictionId: string): Promise<void>;
}

export interface WishlistService {
  getMyWishlist(eventId: string): Promise<Wishlist>;
  addItem(eventId: string, data: WishlistItemInput): Promise<WishlistItem>;
  updateItem(eventId: string, itemId: string, data: WishlistItemInput): Promise<WishlistItem>;
  deleteItem(eventId: string, itemId: string): Promise<void>;
  reorderItems(eventId: string, orderedItemIds: string[]): Promise<Wishlist>;
  getAssignedRecipientWishlist(eventId: string): Promise<Wishlist>;
}

export interface DrawService {
  getDrawStatus(eventId: string): Promise<DrawStatus>;
  startDraw(eventId: string): Promise<DrawResult>;
  getMyAssignment(eventId: string): Promise<MyAssignment | null>;
}

export interface NotificationService {
  getNotifications(): Promise<Notification[]>;
  markAsRead(notificationId: string): Promise<void>;
  markAllAsRead(): Promise<void>;
}
