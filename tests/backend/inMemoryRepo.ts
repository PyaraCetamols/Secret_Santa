import { AppError } from '../../amplify/functions/api/lib/errors';
import type { SecretSantaRepository } from '../../amplify/functions/api/lib/db';
import type {
  ActivityItem,
  AssignmentRecord,
  EventRecord,
  NotificationRecord,
  ParticipantRecord,
  RestrictionRecord,
  UserProfile,
  WishlistRecord,
} from '../../amplify/functions/api/lib/types';

export class InMemorySecretSantaRepository implements SecretSantaRepository {
  private users = new Map<string, UserProfile>();
  private events = new Map<string, EventRecord>();
  private invites = new Map<string, string>();
  private participants = new Map<string, Map<string, ParticipantRecord>>();
  private restrictions = new Map<string, RestrictionRecord[]>();
  private wishlists = new Map<string, WishlistRecord>();
  private assignments = new Map<string, Map<string, AssignmentRecord>>();
  private activities = new Map<string, ActivityItem[]>();
  private notifications = new Map<string, NotificationRecord[]>();

  async getUserProfile(userId: string): Promise<UserProfile | null> {
    return this.users.get(userId) ?? null;
  }

  async upsertUserProfile(profile: UserProfile): Promise<void> {
    this.users.set(profile.id, { ...profile });
  }

  async getEventsForUser(userId: string): Promise<EventRecord[]> {
    const out: EventRecord[] = [];
    for (const [eventId, partMap] of this.participants.entries()) {
      const p = partMap.get(userId);
      if (p && p.status === 'ACTIVE') {
        const ev = this.events.get(eventId);
        if (ev) out.push({ ...ev });
      }
    }
    return out.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getEventById(eventId: string): Promise<EventRecord | null> {
    const ev = this.events.get(eventId);
    return ev ? { ...ev } : null;
  }

  async getEventIdByInviteCode(inviteCode: string): Promise<string | null> {
    return this.invites.get(inviteCode.toUpperCase()) ?? null;
  }

  async createEventTransaction(params: {
    event: EventRecord;
    organiserParticipant: ParticipantRecord;
    activity: ActivityItem;
  }): Promise<void> {
    const code = params.event.inviteCode.toUpperCase();
    if (this.events.has(params.event.id) || this.invites.has(code)) {
      throw new AppError(409, 'CONFLICT', 'Event or invite code already exists.');
    }
    this.events.set(params.event.id, { ...params.event });
    this.invites.set(code, params.event.id);
    const partMap = new Map<string, ParticipantRecord>();
    partMap.set(params.organiserParticipant.userId, { ...params.organiserParticipant });
    this.participants.set(params.event.id, partMap);
    this.activities.set(params.event.id, [{ ...params.activity }]);
  }

  async updateEvent(
    eventId: string,
    updates: Partial<EventRecord>,
    activity: ActivityItem
  ): Promise<EventRecord> {
    const existing = this.events.get(eventId);
    if (!existing) throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    const merged: EventRecord = { ...existing, ...updates };
    this.events.set(eventId, merged);
    const acts = this.activities.get(eventId) ?? [];
    acts.unshift({ ...activity });
    this.activities.set(eventId, acts);
    return { ...merged };
  }

  async joinEventTransaction(params: {
    eventId: string;
    participant: ParticipantRecord;
    openRegistrationIfDraft: boolean;
    activity: ActivityItem;
    organiserNotification?: NotificationRecord;
  }): Promise<EventRecord> {
    const ev = this.events.get(params.eventId);
    if (!ev) throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    if ((ev.status !== 'DRAFT' && ev.status !== 'REGISTRATION_OPEN') || ev.registrationClosed) {
      throw new AppError(409, 'REGISTRATION_CLOSED', 'Registration is closed.');
    }

    const partMap = this.participants.get(params.eventId) ?? new Map<string, ParticipantRecord>();
    partMap.set(params.participant.userId, { ...params.participant });
    this.participants.set(params.eventId, partMap);

    const updated: EventRecord = {
      ...ev,
      status: ev.status === 'DRAFT' && params.openRegistrationIfDraft ? 'REGISTRATION_OPEN' : ev.status,
      participantCount: ev.participantCount + 1,
    };
    this.events.set(params.eventId, updated);

    const acts = this.activities.get(params.eventId) ?? [];
    acts.unshift({ ...params.activity });
    this.activities.set(params.eventId, acts);

    if (params.organiserNotification) {
      this.pushNotif(params.organiserNotification);
    }

    return { ...updated };
  }

  async getParticipants(eventId: string): Promise<ParticipantRecord[]> {
    const partMap = this.participants.get(eventId);
    if (!partMap) return [];
    return Array.from(partMap.values())
      .map((p) => ({ ...p }))
      .sort((a, b) => new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime());
  }

  async getParticipant(eventId: string, userId: string): Promise<ParticipantRecord | null> {
    const p = this.participants.get(eventId)?.get(userId);
    return p ? { ...p } : null;
  }

  async removeParticipantPreDraw(params: {
    eventId: string;
    userId: string;
    activity: ActivityItem;
  }): Promise<void> {
    const ev = this.events.get(params.eventId);
    const p = this.participants.get(params.eventId)?.get(params.userId);
    if (!ev || !p || p.status !== 'ACTIVE') {
      throw new AppError(404, 'PARTICIPANT_NOT_FOUND', 'Active participant not found.');
    }
    p.status = 'WITHDRAWN';
    ev.participantCount = Math.max(0, ev.participantCount - 1);
    const acts = this.activities.get(params.eventId) ?? [];
    acts.unshift({ ...params.activity });
    this.activities.set(params.eventId, acts);
  }

  async getRestrictionsByBlocker(
    eventId: string,
    blockerUserId: string
  ): Promise<RestrictionRecord[]> {
    return (this.restrictions.get(eventId) ?? [])
      .filter((r) => r.blockerUserId === blockerUserId)
      .map((r) => ({ ...r }));
  }

  async getAllRestrictions(eventId: string): Promise<RestrictionRecord[]> {
    return (this.restrictions.get(eventId) ?? []).map((r) => ({ ...r }));
  }

  async putRestriction(restriction: RestrictionRecord): Promise<void> {
    const list = this.restrictions.get(restriction.eventId) ?? [];
    if (
      list.some(
        (r) =>
          r.blockerUserId === restriction.blockerUserId &&
          r.blockedUserId === restriction.blockedUserId
      )
    ) {
      throw new AppError(409, 'DUPLICATE_RESTRICTION', 'This restriction already exists.');
    }
    list.push({ ...restriction });
    this.restrictions.set(restriction.eventId, list);
  }

  async deleteRestrictionById(
    eventId: string,
    blockerUserId: string,
    restrictionId: string
  ): Promise<boolean> {
    const list = this.restrictions.get(eventId) ?? [];
    const idx = list.findIndex(
      (r) => r.id === restrictionId && r.blockerUserId === blockerUserId
    );
    if (idx === -1) return false;
    list.splice(idx, 1);
    this.restrictions.set(eventId, list);
    return true;
  }

  async getWishlist(eventId: string, ownerId: string): Promise<WishlistRecord | null> {
    const wl = this.wishlists.get(`${eventId}#${ownerId}`);
    return wl ? structuredClone(wl) : null;
  }

  async putWishlist(wishlist: WishlistRecord, activity?: ActivityItem): Promise<void> {
    this.wishlists.set(`${wishlist.eventId}#${wishlist.ownerId}`, structuredClone(wishlist));
    if (activity) {
      const acts = this.activities.get(wishlist.eventId) ?? [];
      acts.unshift({ ...activity });
      this.activities.set(wishlist.eventId, acts);
    }
  }

  async getAssignmentForGiver(
    eventId: string,
    giverUserId: string
  ): Promise<AssignmentRecord | null> {
    const a = this.assignments.get(eventId)?.get(giverUserId);
    return a ? { ...a } : null;
  }

  async getAllAssignmentsInternal(eventId: string): Promise<AssignmentRecord[]> {
    const map = this.assignments.get(eventId);
    if (!map) return [];
    return Array.from(map.values()).map((a) => ({ ...a }));
  }

  async commitDrawTransaction(params: {
    eventId: string;
    expectedDrawVersion: number;
    nextDrawVersion: number;
    assignments: AssignmentRecord[];
    activity: ActivityItem;
    notifications: NotificationRecord[];
  }): Promise<void> {
    const ev = this.events.get(params.eventId);
    if (!ev) throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    if (ev.drawVersion !== params.expectedDrawVersion || !ev.registrationClosed) {
      throw new AppError(409, 'CONFLICT', 'Draw precondition failed.');
    }
    ev.status = 'DRAW_COMPLETED';
    ev.drawVersion = params.nextDrawVersion;

    const map = new Map<string, AssignmentRecord>();
    for (const a of params.assignments) {
      map.set(a.giverUserId, { ...a });
    }
    this.assignments.set(params.eventId, map);

    const acts = this.activities.get(params.eventId) ?? [];
    acts.unshift({ ...params.activity });
    this.activities.set(params.eventId, acts);

    for (const n of params.notifications) this.pushNotif(n);
  }

  async commitPostDrawWithdrawalTransaction(params: {
    eventId: string;
    withdrawnUserId: string;
    expectedDrawVersion: number;
    nextDrawVersion: number;
    remainingCount: number;
    assignments: AssignmentRecord[];
    activities: ActivityItem[];
    notifications: NotificationRecord[];
  }): Promise<void> {
    const ev = this.events.get(params.eventId);
    const p = this.participants.get(params.eventId)?.get(params.withdrawnUserId);
    if (!ev || !p) throw new AppError(404, 'NOT_FOUND', 'Event or participant not found.');
    if (ev.status !== 'DRAW_COMPLETED' || ev.drawVersion !== params.expectedDrawVersion) {
      throw new AppError(409, 'CONFLICT', 'Draw version mismatch.');
    }

    p.status = 'WITHDRAWN';
    ev.participantCount = params.remainingCount;
    ev.drawVersion = params.nextDrawVersion;

    const map = new Map<string, AssignmentRecord>();
    for (const a of params.assignments) {
      map.set(a.giverUserId, { ...a });
    }
    this.assignments.set(params.eventId, map);

    const acts = this.activities.get(params.eventId) ?? [];
    for (const act of params.activities) acts.unshift({ ...act });
    this.activities.set(params.eventId, acts);

    for (const n of params.notifications) this.pushNotif(n);
  }

  async getActivityLog(eventId: string): Promise<ActivityItem[]> {
    return (this.activities.get(eventId) ?? []).map((a) => ({ ...a }));
  }

  async getNotifications(userId: string): Promise<NotificationRecord[]> {
    return (this.notifications.get(userId) ?? []).map((n) => ({ ...n }));
  }

  async markNotificationRead(userId: string, notificationId: string): Promise<void> {
    const list = this.notifications.get(userId) ?? [];
    const target = list.find((n) => n.id === notificationId);
    if (target) target.read = true;
  }

  async markAllNotificationsRead(userId: string): Promise<void> {
    const list = this.notifications.get(userId) ?? [];
    for (const n of list) n.read = true;
  }

  private pushNotif(n: NotificationRecord): void {
    const list = this.notifications.get(n.userId) ?? [];
    list.unshift({ ...n });
    this.notifications.set(n.userId, list);
  }
}
