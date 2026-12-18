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
import { solveSecretSantaMatching } from './mockDrawSolver';
import {
  DEMO_USERS,
  SEED_ACTIVITIES,
  SEED_EVENTS,
  SEED_NOTIFICATIONS,
  SEED_PARTICIPANTS,
  SEED_PRIVATE_ASSIGNMENTS,
  SEED_RESTRICTIONS,
  SEED_WISHLISTS,
  type MockUserRecord,
} from './mockSeed';

const SESSION_KEY = 'sss_demo_session_uid';

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function delay(ms = 240): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function makeCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function toPublicUser(u: MockUserRecord): User {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    city: u.city,
    avatarUrl: u.avatarUrl,
  };
}

class MockServerDatabase {
  private users: MockUserRecord[] = [];
  private events: Event[] = [];
  private participants: Record<string, Participant[]> = {};
  private restrictions: Restriction[] = [];
  private wishlists: Wishlist[] = [];
  private activities: ActivityItem[] = [];
  private notifications: Record<string, Notification[]> = {};
  /**
   * STRICTLY PRIVATE IN-MEMORY ASSIGNMENT STORE.
   * Never persisted to browser storage and never returned in full.
   */
  private privateAssignments: Map<string, Map<string, string>> = new Map();
  private updatedFlags: Map<string, Set<string>> = new Map();
  private currentUserId: string | null = null;

  constructor() {
    this.reset(true);
  }

  public reset(preserveSession = false): void {
    this.users = clone(DEMO_USERS);
    this.events = clone(SEED_EVENTS);
    this.participants = clone(SEED_PARTICIPANTS);
    this.restrictions = clone(SEED_RESTRICTIONS);
    this.wishlists = clone(SEED_WISHLISTS);
    this.activities = clone(SEED_ACTIVITIES);
    this.notifications = clone(SEED_NOTIFICATIONS);

    this.privateAssignments = new Map();
    for (const [eventId, mapObj] of Object.entries(SEED_PRIVATE_ASSIGNMENTS)) {
      this.privateAssignments.set(eventId, new Map(Object.entries(mapObj)));
    }

    this.updatedFlags = new Map();
    this.updatedFlags.set('evt-cousins', new Set(['usr-ananya']));

    if (preserveSession) {
      try {
        const saved = sessionStorage.getItem(SESSION_KEY);
        if (saved && this.users.some((u) => u.id === saved)) {
          this.currentUserId = saved;
          return;
        }
      } catch {
        // ignore storage errors
      }
    }
    this.currentUserId = null;
    this.persistSessionUid(null);
  }

  private persistSessionUid(uid: string | null): void {
    try {
      if (uid) {
        sessionStorage.setItem(SESSION_KEY, uid);
      } else {
        sessionStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }

  private requireUser(): MockUserRecord {
    if (!this.currentUserId) {
      throw new Error('Authentication required. Please sign in to continue.');
    }
    const user = this.users.find((u) => u.id === this.currentUserId);
    if (!user) {
      throw new Error('Your session has expired. Please sign in again.');
    }
    return user;
  }

  private getActiveParticipant(eventId: string, userId: string): Participant | undefined {
    const list = this.participants[eventId] ?? [];
    return list.find((p) => p.userId === userId && p.status === 'ACTIVE');
  }

  private requireMember(eventId: string): { user: MockUserRecord; event: Event; participant: Participant } {
    const user = this.requireUser();
    const event = this.events.find((e) => e.id === eventId);
    if (!event) {
      throw new Error('Event not found.');
    }
    const participant = this.getActiveParticipant(eventId, user.id);
    if (!participant) {
      throw new Error('You do not have access to this event.');
    }
    return { user, event, participant };
  }

  private addActivity(eventId: string, type: ActivityItem['type'], title: string, detail: string): void {
    this.activities.unshift({
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      eventId,
      type,
      title,
      detail,
      createdAt: new Date().toISOString(),
    });
  }

  private notifyUser(
    userId: string,
    payload: Omit<Notification, 'id' | 'createdAt' | 'read'>
  ): void {
    if (!this.notifications[userId]) {
      this.notifications[userId] = [];
    }
    this.notifications[userId].unshift({
      ...payload,
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
      read: false,
    });
  }

  // ---- AUTH ----

  public async getCurrentUser(): Promise<User | null> {
    await delay(100);
    if (!this.currentUserId) return null;
    const found = this.users.find((u) => u.id === this.currentUserId);
    return found ? toPublicUser(found) : null;
  }

  public async login(email: string, password: string): Promise<User> {
    await delay(320);
    const normalized = email.trim().toLowerCase();
    const found = this.users.find((u) => u.email.toLowerCase() === normalized);
    if (!found || found.passwordHash !== password) {
      throw new Error('Email or password does not match an existing account.');
    }
    this.currentUserId = found.id;
    this.persistSessionUid(found.id);
    return toPublicUser(found);
  }

  public async signup(data: SignupData): Promise<User> {
    await delay(340);
    const normalized = data.email.trim().toLowerCase();
    if (this.users.some((u) => u.email.toLowerCase() === normalized)) {
      throw new Error('An account with this email address already exists.');
    }
    const newUser: MockUserRecord = {
      id: `usr-${Date.now()}`,
      name: data.name.trim(),
      email: normalized,
      city: data.city?.trim() || 'Bengaluru',
      avatarUrl: `https://i.pravatar.cc/80?u=${encodeURIComponent(normalized)}`,
      passwordHash: data.password,
    };
    this.users.push(newUser);
    this.notifications[newUser.id] = [
      {
        id: `notif-welcome-${Date.now()}`,
        type: 'REMINDER',
        title: 'Welcome to Secret Santa, Sorted',
        message: 'Create your first exchange or open an invitation code to join friends.',
        createdAt: new Date().toISOString(),
        read: false,
      },
    ];
    this.currentUserId = newUser.id;
    this.persistSessionUid(newUser.id);
    return toPublicUser(newUser);
  }

  public async logout(): Promise<void> {
    await delay(150);
    this.currentUserId = null;
    this.persistSessionUid(null);
  }

  public async requestPasswordReset(email: string): Promise<{ message: string }> {
    await delay(280);
    return {
      message: `If an account exists for ${email.trim()}, password reset instructions have been sent.`,
    };
  }

  public async confirmPasswordReset(
    email: string,
    code: string,
    newPassword: string
  ): Promise<void> {
    await delay(280);
    const trimmedCode = code.trim();
    if (!trimmedCode || trimmedCode === '000000') {
      const err = new Error('Incorrect verification code. Please check the OTP and try again.');
      err.name = 'CodeMismatchException';
      throw err;
    }
    if (trimmedCode === '999999') {
      const err = new Error('This verification code has expired. Please request a new OTP.');
      err.name = 'ExpiredCodeException';
      throw err;
    }
    const normalized = email.trim().toLowerCase();
    const found = this.users.find((u) => u.email.toLowerCase() === normalized);
    if (found) {
      found.passwordHash = newPassword;
    }
  }

  public async listDemoUsers(): Promise<User[]> {
    await delay(80);
    return this.users.slice(0, 4).map(toPublicUser);
  }

  public async switchDemoUser(userId: string): Promise<User> {
    await delay(160);
    const found = this.users.find((u) => u.id === userId);
    if (!found) {
      throw new Error('Demo user not found.');
    }
    this.currentUserId = found.id;
    this.persistSessionUid(found.id);
    return toPublicUser(found);
  }

  // ---- EVENTS ----

  private isRegistrationClosedForSharing(event: Event): boolean {
    const exchangeTime = new Date(event.exchangeDate).getTime();
    return (
      event.status === 'DRAW_COMPLETED' ||
      event.status === 'EXCHANGE_COMPLETED' ||
      Boolean(event.registrationClosed) ||
      (!Number.isNaN(exchangeTime) && Date.now() > exchangeTime)
    );
  }

  private toPublicEvent(event: Event): Event {
    const cloned = clone(event);
    if (this.isRegistrationClosedForSharing(cloned)) {
      cloned.inviteCode = undefined;
    }
    return cloned;
  }

  public async getEvents(): Promise<Event[]> {
    await delay(220);
    const user = this.requireUser();
    const myEvents = this.events.filter((ev) =>
      Boolean(this.getActiveParticipant(ev.id, user.id))
    );
    return myEvents.map((ev) => this.toPublicEvent(ev));
  }

  public async getEvent(eventId: string): Promise<Event> {
    await delay(180);
    const { event } = this.requireMember(eventId);
    return this.toPublicEvent(event);
  }

  public async createEvent(data: CreateEventData): Promise<Event> {
    await delay(300);
    const user = this.requireUser();
    const id = `evt-${Date.now()}`;
    const inviteCode = makeCode();
    const status = data.openRegistrationImmediately ? 'REGISTRATION_OPEN' : 'DRAFT';
    const newEvent: Event = {
      id,
      name: data.name.trim(),
      description: data.description?.trim() || undefined,
      organiserId: user.id,
      organiserName: user.name,
      organiserAvatarUrl: user.avatarUrl,
      budget: data.budget,
      budgetMin: data.budgetMin,
      currency: data.currency,
      location: data.location?.trim() || undefined,
      exchangeDate: data.exchangeDate,
      registrationDeadline: data.registrationDeadline,
      registrationClosed: false,
      status,
      participantCount: 1,
      inviteCode,
      drawVersion: 0,
      createdAt: new Date().toISOString(),
    };
    this.events.unshift(newEvent);
    this.participants[id] = [
      {
        id: `part-${id}-${user.id}`,
        userId: user.id,
        name: user.name,
        city: user.city,
        avatarUrl: user.avatarUrl,
        role: 'ORGANISER',
        status: 'ACTIVE',
        joinedAt: new Date().toISOString(),
      },
    ];
    this.addActivity(
      id,
      'EVENT_CREATED',
      'Event created',
      `${user.name} created ${newEvent.name} (${status === 'DRAFT' ? 'Draft' : 'Registration Open'}).`
    );
    return this.toPublicEvent(newEvent);
  }

  public async updateEvent(eventId: string, data: UpdateEventData): Promise<Event> {
    await delay(240);
    const { user, event, participant } = this.requireMember(eventId);
    if (participant.role !== 'ORGANISER' || event.organiserId !== user.id) {
      throw new Error('Only the event organiser can update event settings.');
    }

    if (
      (event.status === 'DRAW_COMPLETED' || event.status === 'EXCHANGE_COMPLETED') &&
      data.registrationClosed === false
    ) {
      throw new Error('Registration cannot be reopened after the draw has completed.');
    }

    const prevStatus = event.status;
    const prevClosed = event.registrationClosed;

    if (data.name !== undefined) event.name = data.name.trim();
    if (data.description !== undefined) event.description = data.description.trim() || undefined;
    if (data.budget !== undefined) event.budget = data.budget;
    if (data.budgetMin !== undefined) event.budgetMin = data.budgetMin;
    if (data.currency !== undefined) event.currency = data.currency;
    if (data.location !== undefined) event.location = data.location.trim() || undefined;
    if (data.exchangeDate !== undefined) event.exchangeDate = data.exchangeDate;
    if (data.registrationDeadline !== undefined) event.registrationDeadline = data.registrationDeadline;
    if (data.status !== undefined) event.status = data.status;
    if (data.registrationClosed !== undefined) event.registrationClosed = data.registrationClosed;

    if (prevStatus !== event.status && event.status === 'REGISTRATION_OPEN') {
      this.addActivity(eventId, 'REGISTRATION_OPENED', 'Registration opened', `${user.name} opened invitations for guests.`);
    } else if (!prevClosed && event.registrationClosed) {
      this.addActivity(eventId, 'REGISTRATION_CLOSED', 'Registration closed', `${user.name} closed registration in preparation for the draw.`);
    } else {
      this.addActivity(eventId, 'EVENT_UPDATED', 'Settings updated', `${user.name} updated the event details.`);
    }

    return this.toPublicEvent(event);
  }

  public async previewInvite(inviteCode: string): Promise<EventInvitePreview> {
    await delay(200);
    const code = inviteCode.trim().toUpperCase();
    const event = this.events.find((e) => e.inviteCode?.toUpperCase() === code);
    if (!event) {
      throw new Error('This invitation code does not match any active Secret Santa event.');
    }
    const alreadyJoined = this.currentUserId
      ? Boolean(this.getActiveParticipant(event.id, this.currentUserId))
      : false;
    const deadlinePassed = new Date(event.registrationDeadline).getTime() < Date.now() - 86400000 * 3;
    const isExpired =
      event.status === 'EXCHANGE_COMPLETED' ||
      event.id === 'evt-expired' ||
      (event.status !== 'DRAW_COMPLETED' && deadlinePassed);

    return {
      eventId: event.id,
      name: event.name,
      description: event.description,
      organiserName: event.organiserName || 'Event Organiser',
      organiserAvatarUrl: event.organiserAvatarUrl,
      budget: event.budget,
      budgetMin: event.budgetMin,
      currency: event.currency,
      location: event.location,
      exchangeDate: event.exchangeDate,
      registrationDeadline: event.registrationDeadline,
      status: event.status,
      registrationClosed: event.registrationClosed,
      participantCount: event.participantCount,
      inviteCode: this.isRegistrationClosedForSharing(event) ? '' : event.inviteCode || code,
      alreadyJoined,
      isExpired,
      drawCompleted: event.status === 'DRAW_COMPLETED' || event.status === 'EXCHANGE_COMPLETED',
    };
  }

  public async joinEvent(inviteCode: string): Promise<Event> {
    await delay(280);
    const user = this.requireUser();
    const code = inviteCode.trim().toUpperCase();
    const event = this.events.find((e) => e.inviteCode?.toUpperCase() === code);
    if (!event) {
      throw new Error('That code does not match this invitation.');
    }
    const exchangeTime = new Date(event.exchangeDate).getTime();
    const exchangePassed = !Number.isNaN(exchangeTime) && Date.now() > exchangeTime;
    if (event.status === 'EXCHANGE_COMPLETED' || event.id === 'evt-expired') {
      throw new Error('This invitation has expired.');
    }
    if (event.status === 'DRAW_COMPLETED') {
      throw new Error(
        'The Secret Santa draw has already been completed. Registration for this event is now closed.'
      );
    }
    if (exchangePassed) {
      throw new Error('Registration for this event is closed. New participants can no longer join.');
    }
    if (event.registrationClosed) {
      throw new Error('Registration is currently closed for this event.');
    }
    const existing = this.getActiveParticipant(event.id, user.id);
    if (existing) {
      throw new Error('You are already a participant in this event.');
    }

    if (!this.participants[event.id]) {
      this.participants[event.id] = [];
    }
    this.participants[event.id].push({
      id: `part-${event.id}-${user.id}-${Date.now()}`,
      userId: user.id,
      name: user.name,
      city: user.city,
      avatarUrl: user.avatarUrl,
      role: 'PARTICIPANT',
      status: 'ACTIVE',
      joinedAt: new Date().toISOString(),
    });
    event.participantCount = this.participants[event.id].filter((p) => p.status === 'ACTIVE').length;
    if (event.status === 'DRAFT') {
      event.status = 'REGISTRATION_OPEN';
    }

    this.addActivity(
      event.id,
      'PARTICIPANT_JOINED',
      'Participant joined',
      `${user.name} joined the exchange (${event.participantCount} guests total).`
    );

    if (event.organiserId !== user.id) {
      this.notifyUser(event.organiserId, {
        eventId: event.id,
        type: 'INVITE',
        title: `${user.name} joined ${event.name}`,
        message: `There are now ${event.participantCount} guests in the exchange.`,
      });
    }

    return this.toPublicEvent(event);
  }

  public async getActivityLog(eventId: string): Promise<ActivityItem[]> {
    await delay(160);
    this.requireMember(eventId);
    const list = this.activities.filter((a) => a.eventId === eventId);
    return clone(list);
  }

  // ---- PARTICIPANTS ----

  public async getParticipants(eventId: string): Promise<Participant[]> {
    await delay(180);
    this.requireMember(eventId);
    const list = (this.participants[eventId] ?? []).filter((p) => p.status === 'ACTIVE');
    return clone(list);
  }

  public async inviteDemoParticipant(
    eventId: string,
    name: string,
    city?: string
  ): Promise<Participant> {
    await delay(240);
    const { user, event, participant } = this.requireMember(eventId);
    if (participant.role !== 'ORGANISER' || event.organiserId !== user.id) {
      throw new Error('Only the organiser can add guests.');
    }
    if (this.isRegistrationClosedForSharing(event)) {
      throw new Error('Registration for this event is closed. New participants can no longer join.');
    }
    const cleanName = name.trim();
    if (!cleanName) {
      throw new Error('Please enter a guest name.');
    }
    const slug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const guestId = `usr-guest-${slug}-${Date.now()}`;
    const guestEmail = `${slug}@example.com`;
    const newUser: MockUserRecord = {
      id: guestId,
      name: cleanName,
      email: guestEmail,
      city: city?.trim() || event.location || 'Bengaluru',
      avatarUrl: `https://i.pravatar.cc/80?u=${encodeURIComponent(guestId)}`,
      passwordHash: 'Winter2026!',
    };
    this.users.push(newUser);

    const newPart: Participant = {
      id: `part-${eventId}-${guestId}`,
      userId: guestId,
      name: cleanName,
      city: newUser.city,
      avatarUrl: newUser.avatarUrl,
      role: 'PARTICIPANT',
      status: 'ACTIVE',
      joinedAt: new Date().toISOString(),
    };
    this.participants[eventId] = [...(this.participants[eventId] ?? []), newPart];
    event.participantCount = this.participants[eventId].filter((p) => p.status === 'ACTIVE').length;
    if (event.status === 'DRAFT') {
      event.status = 'REGISTRATION_OPEN';
    }
    this.addActivity(
      eventId,
      'PARTICIPANT_JOINED',
      'Participant added',
      `${cleanName} joined ${event.name} (${event.participantCount} guests total).`
    );
    return clone(newPart);
  }

  public async removeParticipant(eventId: string, participantId: string): Promise<void> {
    await delay(220);
    const { user, event, participant } = this.requireMember(eventId);
    if (participant.role !== 'ORGANISER' || event.organiserId !== user.id) {
      throw new Error('Only the organiser can remove participants.');
    }
    if (event.status === 'DRAW_COMPLETED' || event.status === 'EXCHANGE_COMPLETED') {
      throw new Error('Participants cannot be removed directly after the draw. They must withdraw so assignments can be safely repaired.');
    }
    const list = this.participants[eventId] ?? [];
    const target = list.find((p) => p.id === participantId && p.status === 'ACTIVE');
    if (!target) {
      throw new Error('Participant not found.');
    }
    if (target.role === 'ORGANISER') {
      throw new Error('The organiser cannot be removed from the event.');
    }
    target.status = 'WITHDRAWN';
    event.participantCount = list.filter((p) => p.status === 'ACTIVE').length;
    this.addActivity(
      eventId,
      'PARTICIPANT_WITHDREW',
      'Participant removed',
      `${target.name} was removed prior to the draw.`
    );
  }

  public async withdrawFromEvent(eventId: string): Promise<WithdrawalResult> {
    await delay(380);
    const { user, event, participant } = this.requireMember(eventId);
    if (participant.role === 'ORGANISER') {
      throw new Error('As the organiser, you cannot withdraw from your own event.');
    }

    const list = this.participants[eventId] ?? [];
    const wasDrawCompleted = event.status === 'DRAW_COMPLETED';

    if (wasDrawCompleted) {
      const remaining = list.filter((p) => p.status === 'ACTIVE' && p.userId !== user.id);
      if (remaining.length < 3) {
        throw new Error(
          'Leaving now would leave fewer than three participants, so the draw cannot be automatically repaired.'
        );
      }

      const prevAssignments = this.privateAssignments.get(eventId) ?? new Map<string, string>();
      const activeRestrictions = this.restrictions.filter(
        (r) =>
          r.eventId === eventId &&
          r.blockerUserId !== user.id &&
          r.blockedUserId !== user.id
      );

      const repair = solveSecretSantaMatching(
        remaining.map((p) => p.userId),
        activeRestrictions,
        prevAssignments,
        true
      );

      if (!repair.ok || !repair.assignments) {
        throw new Error(
          repair.reason ||
            'Unable to repair assignments without violating participant restrictions.'
        );
      }

      // Commit withdrawal + repaired assignment map atomically
      participant.status = 'WITHDRAWN';
      event.participantCount = remaining.length;
      event.drawVersion = (event.drawVersion || 1) + 1;

      const changedUsers = new Set<string>();
      for (const [giver, newReceiver] of repair.assignments.entries()) {
        if (prevAssignments.get(giver) !== newReceiver) {
          changedUsers.add(giver);
        }
      }

      this.privateAssignments.set(eventId, repair.assignments);
      this.updatedFlags.set(eventId, changedUsers);

      this.addActivity(
        eventId,
        'PARTICIPANT_WITHDREW',
        'Participant withdrew',
        `${user.name} withdrew from ${event.name}.`
      );
      this.addActivity(
        eventId,
        'ASSIGNMENT_UPDATED',
        `Assignments repaired (Version ${event.drawVersion})`,
        'Affected participants were notified while preserving unaffected matches.'
      );

      for (const uid of changedUsers) {
        this.notifyUser(uid, {
          eventId,
          type: 'ASSIGNMENT_UPDATE',
          title: `Assignment updated — ${event.name}`,
          message: `Draw version ${event.drawVersion} is ready after a participant withdrawal. Please reveal your updated parcel.`,
        });
      }

      this.notifyUser(event.organiserId, {
        eventId,
        type: 'WITHDRAWAL',
        title: `Guest withdrew from ${event.name}`,
        message: `${user.name} left the event. The service updated affected assignments (Draw version ${event.drawVersion}).`,
      });

      return {
        success: true,
        repairedAssignments: true,
        message: `You have withdrawn from ${event.name}. Affected assignments were safely updated by the service.`,
      };
    }

    participant.status = 'WITHDRAWN';
    event.participantCount = list.filter((p) => p.status === 'ACTIVE').length;
    this.addActivity(
      eventId,
      'PARTICIPANT_WITHDREW',
      'Participant withdrew',
      `${user.name} left ${event.name}.`
    );

    return {
      success: true,
      repairedAssignments: false,
      message: `You have left ${event.name}.`,
    };
  }

  // ---- RESTRICTIONS ----

  public async getMyRestrictions(eventId: string): Promise<Restriction[]> {
    await delay(150);
    const { user } = this.requireMember(eventId);
    const mine = this.restrictions.filter(
      (r) => r.eventId === eventId && r.blockerUserId === user.id
    );
    return clone(mine);
  }

  public async addRestriction(eventId: string, blockedUserId: string): Promise<Restriction> {
    await delay(200);
    const { user, event } = this.requireMember(eventId);
    if (event.status === 'DRAW_COMPLETED' || event.status === 'EXCHANGE_COMPLETED') {
      throw new Error('Restrictions cannot be changed after the draw is completed.');
    }
    if (blockedUserId === user.id) {
      throw new Error('You cannot add a restriction for yourself (you are never assigned to yourself).');
    }
    const target = this.getActiveParticipant(eventId, blockedUserId);
    if (!target) {
      throw new Error('Selected person is not an active participant in this event.');
    }
    const duplicate = this.restrictions.find(
      (r) =>
        r.eventId === eventId &&
        r.blockerUserId === user.id &&
        r.blockedUserId === blockedUserId
    );
    if (duplicate) {
      throw new Error(`You have already blocked ${target.name}.`);
    }

    const created: Restriction = {
      id: `res-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      eventId,
      blockerUserId: user.id,
      blockedUserId,
      blockedUserName: target.name,
      createdAt: new Date().toISOString(),
    };
    this.restrictions.push(created);
    return clone(created);
  }

  public async removeRestriction(eventId: string, restrictionId: string): Promise<void> {
    await delay(160);
    const { user, event } = this.requireMember(eventId);
    if (event.status === 'DRAW_COMPLETED' || event.status === 'EXCHANGE_COMPLETED') {
      throw new Error('Restrictions cannot be changed after the draw is completed.');
    }
    const idx = this.restrictions.findIndex(
      (r) => r.id === restrictionId && r.eventId === eventId && r.blockerUserId === user.id
    );
    if (idx === -1) {
      throw new Error('Restriction not found or you do not have permission to remove it.');
    }
    this.restrictions.splice(idx, 1);
  }

  // ---- WISHLISTS ----

  private ensureMyWishlist(eventId: string, user: MockUserRecord): Wishlist {
    let wl = this.wishlists.find((w) => w.eventId === eventId && w.ownerId === user.id);
    if (!wl) {
      wl = {
        id: `wl-${eventId}-${user.id}`,
        eventId,
        ownerId: user.id,
        ownerName: user.name,
        items: [],
        updatedAt: new Date().toISOString(),
      };
      this.wishlists.push(wl);
    }
    return wl;
  }

  private assertWishlistEditable(event: Event): void {
    const exchangeTime = new Date(event.exchangeDate).getTime();
    if (!Number.isNaN(exchangeTime) && Date.now() > exchangeTime) {
      throw new Error(
        `The exchange date (${event.exchangeDate.slice(0, 10)}) has passed. This wishlist is now read-only.`
      );
    }
  }

  public async getMyWishlist(eventId: string): Promise<Wishlist> {
    await delay(180);
    const { user } = this.requireMember(eventId);
    const wl = this.ensureMyWishlist(eventId, user);
    return clone(wl);
  }

  public async addItem(eventId: string, data: WishlistItemInput): Promise<WishlistItem> {
    await delay(200);
    const { user, event } = this.requireMember(eventId);
    this.assertWishlistEditable(event);
    const wl = this.ensureMyWishlist(eventId, user);
    const newItem: WishlistItem = {
      id: `wi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: data.name.trim(),
      description: data.description?.trim() || undefined,
      productUrl: data.productUrl?.trim() || undefined,
      imageUrl: data.imageUrl?.trim() || undefined,
      estimatedPrice: data.estimatedPrice,
      priority: data.priority ?? 'MEDIUM',
      order: wl.items.length,
    };
    wl.items.push(newItem);
    wl.updatedAt = new Date().toISOString();
    this.addActivity(eventId, 'WISHLIST_UPDATED', 'Wishlist updated', `${user.name} updated their gift wishlist.`);
    return clone(newItem);
  }

  public async updateItem(
    eventId: string,
    itemId: string,
    data: WishlistItemInput
  ): Promise<WishlistItem> {
    await delay(180);
    const { user, event } = this.requireMember(eventId);
    this.assertWishlistEditable(event);
    const wl = this.ensureMyWishlist(eventId, user);
    const item = wl.items.find((i) => i.id === itemId);
    if (!item) {
      throw new Error('Wishlist item not found.');
    }
    item.name = data.name.trim();
    item.description = data.description?.trim() || undefined;
    item.productUrl = data.productUrl?.trim() || undefined;
    item.imageUrl = data.imageUrl?.trim() || undefined;
    item.estimatedPrice = data.estimatedPrice;
    if (data.priority) item.priority = data.priority;
    wl.updatedAt = new Date().toISOString();
    return clone(item);
  }

  public async deleteItem(eventId: string, itemId: string): Promise<void> {
    await delay(160);
    const { user, event } = this.requireMember(eventId);
    this.assertWishlistEditable(event);
    const wl = this.ensureMyWishlist(eventId, user);
    const idx = wl.items.findIndex((i) => i.id === itemId);
    if (idx === -1) {
      throw new Error('Wishlist item not found.');
    }
    wl.items.splice(idx, 1);
    wl.items.forEach((it, index) => {
      it.order = index;
    });
    wl.updatedAt = new Date().toISOString();
  }

  public async reorderItems(eventId: string, orderedItemIds: string[]): Promise<Wishlist> {
    await delay(140);
    const { user, event } = this.requireMember(eventId);
    this.assertWishlistEditable(event);
    const wl = this.ensureMyWishlist(eventId, user);
    const byId = new Map(wl.items.map((i) => [i.id, i]));
    const reordered: WishlistItem[] = [];
    orderedItemIds.forEach((id, index) => {
      const found = byId.get(id);
      if (found) {
        found.order = index;
        reordered.push(found);
        byId.delete(id);
      }
    });
    for (const leftover of byId.values()) {
      leftover.order = reordered.length;
      reordered.push(leftover);
    }
    wl.items = reordered;
    wl.updatedAt = new Date().toISOString();
    return clone(wl);
  }

  /**
   * STRICT PRIVACY: Only returns the wishlist of the currently authenticated user's
   * assigned recipient, and ONLY after the draw has completed.
   */
  public async getAssignedRecipientWishlist(eventId: string): Promise<Wishlist> {
    await delay(200);
    const { user, event } = this.requireMember(eventId);
    if (event.status !== 'DRAW_COMPLETED' && event.status !== 'EXCHANGE_COMPLETED') {
      throw new Error('Recipient wishlists are sealed until the draw is completed.');
    }
    const eventMap = this.privateAssignments.get(eventId);
    const recipientId = eventMap?.get(user.id);
    if (!recipientId) {
      throw new Error('No assignment found for your account in this event.');
    }
    const recipientUser = this.users.find((u) => u.id === recipientId);
    let wl = this.wishlists.find((w) => w.eventId === eventId && w.ownerId === recipientId);
    if (!wl) {
      wl = {
        id: `wl-${eventId}-${recipientId}`,
        eventId,
        ownerId: recipientId,
        ownerName: recipientUser?.name || 'Recipient',
        items: [],
        updatedAt: new Date().toISOString(),
      };
    }
    return clone(wl);
  }

  // ---- DRAW & PRIVATE ASSIGNMENT ----

  public async getDrawStatus(eventId: string): Promise<DrawStatus> {
    await delay(180);
    const { user, event } = this.requireMember(eventId);
    const active = (this.participants[eventId] ?? []).filter((p) => p.status === 'ACTIVE');
    const participantCount = active.length;
    const minimumParticipants = 3;
    const registrationClosed = Boolean(event.registrationClosed);
    const hasAlreadyDrawn =
      event.status === 'DRAW_COMPLETED' || event.status === 'EXCHANGE_COMPLETED';

    const issues: string[] = [];
    if (participantCount < minimumParticipants) {
      issues.push(
        `Need at least ${minimumParticipants} active participants (currently ${participantCount}).`
      );
    }
    if (!registrationClosed && !hasAlreadyDrawn) {
      issues.push('Registration must be closed before starting the draw.');
    }

    const eventMap = this.privateAssignments.get(eventId);
    const hasAssignmentForCurrentUser = Boolean(eventMap?.get(user.id));
    const assignmentUpdated = Boolean(this.updatedFlags.get(eventId)?.has(user.id));

    return {
      eventId,
      status: event.status,
      drawVersion: event.drawVersion || 0,
      hasAssignmentForCurrentUser,
      assignmentUpdated,
      readiness: {
        canStartDraw: issues.length === 0 && !hasAlreadyDrawn,
        participantCount,
        minimumParticipants,
        registrationClosed,
        hasAlreadyDrawn,
        issues,
      },
    };
  }

  public async startDraw(eventId: string): Promise<DrawResult> {
    await delay(900); // realistic draw processing feel
    const { user, event, participant } = this.requireMember(eventId);
    if (participant.role !== 'ORGANISER' || event.organiserId !== user.id) {
      return {
        success: false,
        eventId,
        drawVersion: event.drawVersion || 0,
        errorCode: 'UNAUTHORIZED',
        message: 'Only the event organiser can start the draw.',
      };
    }
    if (event.status === 'DRAW_COMPLETED' || event.status === 'EXCHANGE_COMPLETED') {
      return {
        success: false,
        eventId,
        drawVersion: event.drawVersion || 1,
        errorCode: 'ALREADY_DRAWN',
        message: 'The draw has already been completed for this event.',
      };
    }
    const active = (this.participants[eventId] ?? []).filter((p) => p.status === 'ACTIVE');
    if (active.length < 3) {
      return {
        success: false,
        eventId,
        drawVersion: event.drawVersion || 0,
        errorCode: 'INSUFFICIENT_PARTICIPANTS',
        message: 'At least three active participants are needed before running the draw.',
      };
    }
    if (!event.registrationClosed) {
      return {
        success: false,
        eventId,
        drawVersion: event.drawVersion || 0,
        errorCode: 'REGISTRATION_OPEN',
        message: 'Close registration first so no new participants join mid-draw.',
      };
    }

    const activeUserIds = active.map((p) => p.userId);
    const eventRestrictions = this.restrictions.filter((r) => r.eventId === eventId);
    const solved = solveSecretSantaMatching(activeUserIds, eventRestrictions);

    if (!solved.ok || !solved.assignments) {
      return {
        success: false,
        eventId,
        drawVersion: event.drawVersion || 0,
        errorCode: 'IMPOSSIBLE_MATCHING',
        message:
          solved.reason ||
          'No valid matching could be formed with the current participant restrictions.',
      };
    }

    // Store strictly in private server map
    this.privateAssignments.set(eventId, solved.assignments);
    this.updatedFlags.set(eventId, new Set());
    event.status = 'DRAW_COMPLETED';
    event.registrationClosed = true;
    event.drawVersion = (event.drawVersion || 0) + 1;

    this.addActivity(
      eventId,
      'DRAW_COMPLETED',
      `Draw completed (Version ${event.drawVersion})`,
      `All ${active.length} participants were matched privately.`
    );

    for (const p of active) {
      this.notifyUser(p.userId, {
        eventId,
        type: 'DRAW',
        title: `Your parcel is sealed — ${event.name}`,
        message: `The draw is complete. Open your private parcel to see who you are gifting.`,
      });
    }

    return {
      success: true,
      eventId,
      drawVersion: event.drawVersion,
      message: `Draw completed! All ${active.length} parcels are sealed and ready to reveal.`,
    };
  }

  public async getMyAssignment(eventId: string): Promise<MyAssignment | null> {
    await delay(220);
    const { user, event } = this.requireMember(eventId);
    if (event.status !== 'DRAW_COMPLETED' && event.status !== 'EXCHANGE_COMPLETED') {
      return null;
    }
    const eventMap = this.privateAssignments.get(eventId);
    const recipientId = eventMap?.get(user.id);
    if (!recipientId) {
      return null;
    }
    const recipientUser = this.users.find((u) => u.id === recipientId);
    if (!recipientUser) {
      return null;
    }

    return {
      eventId: event.id,
      eventName: event.name,
      drawVersion: event.drawVersion || 1,
      assignmentUpdated: Boolean(this.updatedFlags.get(eventId)?.has(user.id)),
      budget: event.budget,
      budgetMin: event.budgetMin,
      currency: event.currency,
      exchangeDate: event.exchangeDate,
      registrationDeadline: event.registrationDeadline,
      recipient: {
        id: recipientUser.id,
        name: recipientUser.name,
        city: recipientUser.city,
        email: recipientUser.email,
        avatarUrl: recipientUser.avatarUrl,
      },
    };
  }

  // ---- NOTIFICATIONS ----

  public async getNotifications(): Promise<Notification[]> {
    await delay(140);
    const user = this.requireUser();
    return clone(this.notifications[user.id] ?? []);
  }

  public async markAsRead(notificationId: string): Promise<void> {
    await delay(80);
    const user = this.requireUser();
    const list = this.notifications[user.id] ?? [];
    const target = list.find((n) => n.id === notificationId);
    if (target) target.read = true;
  }

  public async markAllAsRead(): Promise<void> {
    await delay(100);
    const user = this.requireUser();
    const list = this.notifications[user.id] ?? [];
    list.forEach((n) => {
      n.read = true;
    });
  }
}

export const mockDb = new MockServerDatabase();
