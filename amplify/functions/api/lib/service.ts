import { randomUUID } from 'node:crypto';
import type { SecretSantaRepository } from './db';
import { AppError } from './errors';
import { solveSecretSantaMatching } from './solver';
import type {
  ActivityItem,
  AssignmentRecord,
  CallerIdentity,
  CreateEventData,
  DrawResult,
  DrawStatus,
  EventInvitePreview,
  EventRecord,
  EventStatus,
  MyAssignment,
  NotificationRecord,
  ParticipantRecord,
  RestrictionRecord,
  UpdateEventData,
  UserProfile,
  WishlistItem,
  WishlistItemInput,
  WishlistPriority,
  WishlistRecord,
  WithdrawalResult,
} from './types';

function makeInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function makeActivity(
  eventId: string,
  type: ActivityItem['type'],
  title: string,
  detail: string
): ActivityItem {
  return {
    id: `act-${randomUUID().slice(0, 8)}`,
    eventId,
    type,
    title,
    detail,
    createdAt: new Date().toISOString(),
  };
}

function makeNotification(
  userId: string,
  payload: Omit<NotificationRecord, 'id' | 'userId' | 'createdAt' | 'read'>
): NotificationRecord {
  return {
    ...payload,
    id: `notif-${randomUUID().slice(0, 8)}`,
    userId,
    createdAt: new Date().toISOString(),
    read: false,
  };
}

const VALID_PRIORITIES = new Set<WishlistPriority>(['LOW', 'MEDIUM', 'HIGH']);
const VALID_CURRENCIES = new Set(['INR', 'USD', 'GBP', 'EUR']);

export class SecretSantaBackendService {
  private readonly repo: SecretSantaRepository;

  constructor(repo: SecretSantaRepository) {
    this.repo = repo;
  }

  public async ensureUserProfile(caller: CallerIdentity): Promise<UserProfile> {
    const existing = await this.repo.getUserProfile(caller.userId);
    const now = new Date().toISOString();
    const profile: UserProfile = {
      id: caller.userId,
      name: caller.name.trim() || existing?.name || 'Secret Santa Guest',
      email: caller.email.trim().toLowerCase() || existing?.email || '',
      city: caller.city?.trim() || existing?.city,
      avatarUrl: existing?.avatarUrl,
      createdAt: existing?.createdAt ?? now,
    };
    if (
      !existing ||
      existing.name !== profile.name ||
      existing.email !== profile.email ||
      (caller.city && caller.city.trim() !== existing.city)
    ) {
      await this.repo.upsertUserProfile(profile);
    }
    return profile;
  }

  private async requireMember(
    caller: CallerIdentity,
    eventId: string
  ): Promise<{ event: EventRecord; participant: ParticipantRecord }> {
    const [event, participant] = await Promise.all([
      this.repo.getEventById(eventId),
      this.repo.getParticipant(eventId, caller.userId),
    ]);
    if (!event) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }
    if (!participant || participant.status !== 'ACTIVE') {
      throw new AppError(403, 'FORBIDDEN', 'You do not have access to this event.');
    }
    return { event, participant };
  }

  // ---- EVENTS ----

  private isRegistrationClosedForSharing(event: EventRecord): boolean {
    const exchangeTime = new Date(event.exchangeDate).getTime();
    return (
      event.status === 'DRAW_COMPLETED' ||
      event.status === 'EXCHANGE_COMPLETED' ||
      Boolean(event.registrationClosed) ||
      (!Number.isNaN(exchangeTime) && Date.now() > exchangeTime)
    );
  }

  private sanitizeEventForClient(event: EventRecord): EventRecord {
    if (!this.isRegistrationClosedForSharing(event)) {
      return event;
    }
    return {
      ...event,
      inviteCode: '',
    };
  }

  public async getEvents(caller: CallerIdentity): Promise<EventRecord[]> {
    await this.ensureUserProfile(caller);
    const events = await this.repo.getEventsForUser(caller.userId);
    return events.map((ev) => this.sanitizeEventForClient(ev));
  }

  public async getEvent(caller: CallerIdentity, eventId: string): Promise<EventRecord> {
    const { event } = await this.requireMember(caller, eventId);
    return this.sanitizeEventForClient(event);
  }

  public async createEvent(caller: CallerIdentity, data: CreateEventData): Promise<EventRecord> {
    const profile = await this.ensureUserProfile(caller);

    const name = data.name?.trim();
    if (!name || name.length < 2) {
      throw new AppError(400, 'INVALID_INPUT', 'Event name must be at least 2 characters.');
    }
    if (typeof data.budget !== 'number' || Number.isNaN(data.budget) || data.budget < 0) {
      throw new AppError(400, 'INVALID_INPUT', 'Maximum gift budget must be non-negative.');
    }
    if (
      data.budgetMin !== undefined &&
      (Number.isNaN(data.budgetMin) || data.budgetMin < 0 || data.budgetMin > data.budget)
    ) {
      throw new AppError(400, 'INVALID_INPUT', 'Minimum budget cannot exceed maximum budget.');
    }
    if (!data.exchangeDate || !data.registrationDeadline) {
      throw new AppError(400, 'INVALID_INPUT', 'Exchange date and registration deadline are required.');
    }
    if (new Date(data.registrationDeadline).getTime() > new Date(data.exchangeDate).getTime()) {
      throw new AppError(
        400,
        'INVALID_INPUT',
        'Registration deadline cannot be after the exchange date.'
      );
    }
    const currency = VALID_CURRENCIES.has(data.currency) ? data.currency : 'INR';
    const status: EventStatus = data.openRegistrationImmediately ? 'REGISTRATION_OPEN' : 'DRAFT';
    const now = new Date().toISOString();
    const eventId = `evt-${randomUUID().slice(0, 12)}`;

    for (let attempt = 0; attempt < 3; attempt++) {
      const inviteCode = makeInviteCode();
      const event: EventRecord = {
        id: eventId,
        name,
        description: data.description?.trim() || undefined,
        organiserId: caller.userId,
        organiserName: profile.name,
        organiserAvatarUrl: profile.avatarUrl,
        budget: data.budget,
        budgetMin: data.budgetMin,
        currency,
        location: data.location?.trim() || undefined,
        exchangeDate: data.exchangeDate,
        registrationDeadline: data.registrationDeadline,
        registrationClosed: false,
        status,
        participantCount: 1,
        inviteCode,
        drawVersion: 0,
        createdAt: now,
      };

      const organiserParticipant: ParticipantRecord = {
        id: `part-${eventId}-${caller.userId}`,
        eventId,
        userId: caller.userId,
        name: profile.name,
        city: profile.city,
        avatarUrl: profile.avatarUrl,
        role: 'ORGANISER',
        status: 'ACTIVE',
        joinedAt: now,
      };

      const activity = makeActivity(
        eventId,
        'EVENT_CREATED',
        'Event created',
        `${profile.name} created ${name} (${status === 'DRAFT' ? 'Draft' : 'Registration Open'}).`
      );

      try {
        await this.repo.createEventTransaction({ event, organiserParticipant, activity });
        return this.sanitizeEventForClient(event);
      } catch (err) {
        if (err instanceof AppError && err.code === 'CONFLICT' && attempt < 2) {
          continue;
        }
        throw err;
      }
    }

    throw new AppError(500, 'INVITE_GENERATION_FAILED', 'Unable to allocate a unique invite code.');
  }

  public async updateEvent(
    caller: CallerIdentity,
    eventId: string,
    data: UpdateEventData
  ): Promise<EventRecord> {
    const { event, participant } = await this.requireMember(caller, eventId);
    if (participant.role !== 'ORGANISER' || event.organiserId !== caller.userId) {
      throw new AppError(403, 'UNAUTHORIZED', 'Only the event organiser can update event settings.');
    }

    const nextName = data.name !== undefined ? data.name.trim() : event.name;
    if (!nextName || nextName.length < 2) {
      throw new AppError(400, 'INVALID_INPUT', 'Event name must be at least 2 characters.');
    }

    const nextBudget = data.budget !== undefined ? data.budget : event.budget;
    const nextBudgetMin = data.budgetMin !== undefined ? data.budgetMin : event.budgetMin;
    if (Number.isNaN(nextBudget) || nextBudget < 0) {
      throw new AppError(400, 'INVALID_INPUT', 'Gift budget must be non-negative.');
    }
    if (
      nextBudgetMin !== undefined &&
      (Number.isNaN(nextBudgetMin) || nextBudgetMin < 0 || nextBudgetMin > nextBudget)
    ) {
      throw new AppError(400, 'INVALID_INPUT', 'Minimum budget cannot exceed maximum budget.');
    }

    const nextExchangeDate = data.exchangeDate ?? event.exchangeDate;
    const nextDeadline = data.registrationDeadline ?? event.registrationDeadline;
    if (new Date(nextDeadline).getTime() > new Date(nextExchangeDate).getTime()) {
      throw new AppError(
        400,
        'INVALID_INPUT',
        'Registration deadline cannot be after the exchange date.'
      );
    }

    const nextStatus = data.status ?? event.status;
    if (nextStatus !== event.status) {
      this.assertValidStatusTransition(event.status, nextStatus);
    }

    const nextClosed =
      data.registrationClosed !== undefined ? data.registrationClosed : event.registrationClosed;
    if (
      (event.status === 'DRAW_COMPLETED' || event.status === 'EXCHANGE_COMPLETED') &&
      nextClosed === false
    ) {
      throw new AppError(
        409,
        'INVALID_STATUS_TRANSITION',
        'Registration cannot be reopened after the draw has completed.'
      );
    }

    let activity: ActivityItem;
    if (event.status !== nextStatus && nextStatus === 'REGISTRATION_OPEN') {
      activity = makeActivity(
        eventId,
        'REGISTRATION_OPENED',
        'Registration opened',
        `${caller.name} opened invitations for guests.`
      );
    } else if (!event.registrationClosed && nextClosed) {
      activity = makeActivity(
        eventId,
        'REGISTRATION_CLOSED',
        'Registration closed',
        `${caller.name} closed registration in preparation for the draw.`
      );
    } else {
      activity = makeActivity(
        eventId,
        'EVENT_UPDATED',
        'Settings updated',
        `${caller.name} updated the event details.`
      );
    }

    const updated = await this.repo.updateEvent(
      eventId,
      {
        name: nextName,
        description:
          data.description !== undefined ? data.description.trim() || undefined : event.description,
        budget: nextBudget,
        budgetMin: nextBudgetMin,
        currency:
          data.currency !== undefined && VALID_CURRENCIES.has(data.currency)
            ? data.currency
            : event.currency,
        location:
          data.location !== undefined ? data.location.trim() || undefined : event.location,
        exchangeDate: nextExchangeDate,
        registrationDeadline: nextDeadline,
        status: nextStatus,
        registrationClosed: nextClosed,
      },
      activity
    );
    return this.sanitizeEventForClient(updated);
  }

  private assertValidStatusTransition(from: EventStatus, to: EventStatus): void {
    const allowed: Record<EventStatus, EventStatus[]> = {
      DRAFT: ['DRAFT', 'REGISTRATION_OPEN'],
      REGISTRATION_OPEN: ['DRAFT', 'REGISTRATION_OPEN'],
      DRAW_COMPLETED: ['DRAW_COMPLETED', 'EXCHANGE_COMPLETED'],
      EXCHANGE_COMPLETED: ['EXCHANGE_COMPLETED'],
    };
    if (!allowed[from].includes(to)) {
      throw new AppError(
        409,
        'INVALID_STATUS_TRANSITION',
        `Cannot change event status directly from ${from} to ${to}.`
      );
    }
  }

  public async previewInvite(
    inviteCode: string,
    caller?: CallerIdentity | null
  ): Promise<EventInvitePreview> {
    const code = inviteCode.trim().toUpperCase();
    if (!code) {
      throw new AppError(400, 'INVALID_INPUT', 'Invitation code is required.');
    }
    const eventId = await this.repo.getEventIdByInviteCode(code);
    if (!eventId) {
      throw new AppError(
        404,
        'INVALID_INVITE',
        'This invitation code does not match any active Secret Santa event.'
      );
    }
    const event = await this.repo.getEventById(eventId);
    if (!event) {
      throw new AppError(
        404,
        'INVALID_INVITE',
        'This invitation code does not match any active Secret Santa event.'
      );
    }

    let alreadyJoined = false;
    if (caller) {
      const part = await this.repo.getParticipant(event.id, caller.userId);
      alreadyJoined = Boolean(part && part.status === 'ACTIVE');
    }

    const deadlinePassed =
      new Date(event.registrationDeadline).getTime() < Date.now() - 86400000 * 3;
    const isExpired =
      event.status === 'EXCHANGE_COMPLETED' ||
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

  public async joinEvent(caller: CallerIdentity, inviteCode: string): Promise<EventRecord> {
    const profile = await this.ensureUserProfile(caller);
    const code = inviteCode.trim().toUpperCase();
    if (!code) {
      throw new AppError(400, 'INVALID_INPUT', 'Invitation code is required.');
    }

    const eventId = await this.repo.getEventIdByInviteCode(code);
    if (!eventId) {
      throw new AppError(404, 'INVALID_INVITE', 'That code does not match this invitation.');
    }
    const event = await this.repo.getEventById(eventId);
    if (!event) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }

    const deadlinePassed =
      new Date(event.registrationDeadline).getTime() < Date.now() - 86400000 * 3;
    const exchangeTime = new Date(event.exchangeDate).getTime();
    const exchangePassed = !Number.isNaN(exchangeTime) && Date.now() > exchangeTime;
    if (event.status === 'EXCHANGE_COMPLETED') {
      throw new AppError(409, 'INVITE_EXPIRED', 'This invitation has expired.');
    }
    if (event.status === 'DRAW_COMPLETED') {
      throw new AppError(
        409,
        'ALREADY_DRAWN',
        'The Secret Santa draw has already been completed. Registration for this event is now closed.'
      );
    }
    if (exchangePassed) {
      throw new AppError(
        409,
        'REGISTRATION_CLOSED',
        'Registration for this event is closed. New participants can no longer join.'
      );
    }
    if (deadlinePassed) {
      throw new AppError(409, 'INVITE_EXPIRED', 'This invitation has expired.');
    }
    if (event.registrationClosed) {
      throw new AppError(409, 'REGISTRATION_CLOSED', 'Registration is currently closed for this event.');
    }

    const existing = await this.repo.getParticipant(event.id, caller.userId);
    if (existing && existing.status === 'ACTIVE') {
      throw new AppError(409, 'DUPLICATE_MEMBERSHIP', 'You are already a participant in this event.');
    }

    const now = new Date().toISOString();
    const participant: ParticipantRecord = {
      id: `part-${event.id}-${caller.userId}`,
      eventId: event.id,
      userId: caller.userId,
      name: profile.name,
      city: profile.city,
      avatarUrl: profile.avatarUrl,
      role: 'PARTICIPANT',
      status: 'ACTIVE',
      joinedAt: now,
    };

    const nextCount = event.participantCount + 1;
    const activity = makeActivity(
      event.id,
      'PARTICIPANT_JOINED',
      'Participant joined',
      `${profile.name} joined the exchange (${nextCount} guests total).`
    );

    const organiserNotification =
      event.organiserId !== caller.userId
        ? makeNotification(event.organiserId, {
            eventId: event.id,
            type: 'INVITE',
            title: `${profile.name} joined ${event.name}`,
            message: `There are now ${nextCount} guests in the exchange.`,
          })
        : undefined;

    const joined = await this.repo.joinEventTransaction({
      eventId: event.id,
      participant,
      openRegistrationIfDraft: event.status === 'DRAFT',
      activity,
      organiserNotification,
    });
    return this.sanitizeEventForClient(joined);
  }

  public async getActivityLog(caller: CallerIdentity, eventId: string): Promise<ActivityItem[]> {
    await this.requireMember(caller, eventId);
    return this.repo.getActivityLog(eventId);
  }

  // ---- PARTICIPANTS ----

  public async getParticipants(
    caller: CallerIdentity,
    eventId: string
  ): Promise<ParticipantRecord[]> {
    await this.requireMember(caller, eventId);
    const list = await this.repo.getParticipants(eventId);
    return list.filter((p) => p.status === 'ACTIVE');
  }

  public async removeParticipant(
    caller: CallerIdentity,
    eventId: string,
    participantId: string
  ): Promise<void> {
    const { event, participant } = await this.requireMember(caller, eventId);
    if (participant.role !== 'ORGANISER' || event.organiserId !== caller.userId) {
      throw new AppError(403, 'UNAUTHORIZED', 'Only the organiser can remove participants.');
    }
    if (event.status === 'DRAW_COMPLETED' || event.status === 'EXCHANGE_COMPLETED') {
      throw new AppError(
        409,
        'ALREADY_DRAWN',
        'Participants cannot be removed directly after the draw. They must withdraw so assignments can be safely repaired.'
      );
    }

    const list = await this.repo.getParticipants(eventId);
    const target = list.find(
      (p) => (p.id === participantId || p.userId === participantId) && p.status === 'ACTIVE'
    );
    if (!target) {
      throw new AppError(404, 'PARTICIPANT_NOT_FOUND', 'Participant not found.');
    }
    if (target.role === 'ORGANISER') {
      throw new AppError(400, 'INVALID_OPERATION', 'The organiser cannot be removed from the event.');
    }

    const activity = makeActivity(
      eventId,
      'PARTICIPANT_WITHDREW',
      'Participant removed',
      `${target.name} was removed prior to the draw.`
    );
    await this.repo.removeParticipantPreDraw({ eventId, userId: target.userId, activity });
  }

  public async withdrawFromEvent(
    caller: CallerIdentity,
    eventId: string
  ): Promise<WithdrawalResult> {
    const { event, participant } = await this.requireMember(caller, eventId);
    if (participant.role === 'ORGANISER') {
      throw new AppError(
        400,
        'ORGANISER_CANNOT_WITHDRAW',
        'As the organiser, you cannot withdraw from your own event.'
      );
    }
    if (event.status === 'EXCHANGE_COMPLETED') {
      throw new AppError(
        409,
        'EXCHANGE_COMPLETED',
        'Cannot withdraw after the gift exchange has already completed.'
      );
    }

    if (event.status !== 'DRAW_COMPLETED') {
      const activity = makeActivity(
        eventId,
        'PARTICIPANT_WITHDREW',
        'Participant withdrew',
        `${participant.name} left ${event.name}.`
      );
      await this.repo.removeParticipantPreDraw({
        eventId,
        userId: caller.userId,
        activity,
      });
      return {
        success: true,
        repairedAssignments: false,
        message: `You have left ${event.name}.`,
      };
    }

    // Post-draw repair workflow
    const allParticipants = await this.repo.getParticipants(eventId);
    const remaining = allParticipants.filter(
      (p) => p.status === 'ACTIVE' && p.userId !== caller.userId
    );
    if (remaining.length < 3) {
      throw new AppError(
        409,
        'INSUFFICIENT_PARTICIPANTS',
        'Leaving now would leave fewer than three participants, so the draw cannot be automatically repaired.'
      );
    }

    const [allRestrictions, prevAssignmentsList] = await Promise.all([
      this.repo.getAllRestrictions(eventId),
      this.repo.getAllAssignmentsInternal(eventId),
    ]);

    const prevMap = new Map<string, string>();
    for (const a of prevAssignmentsList) {
      prevMap.set(a.giverUserId, a.recipientUserId);
    }

    const activeRestrictions = allRestrictions.filter(
      (r) => r.blockerUserId !== caller.userId && r.blockedUserId !== caller.userId
    );

    const repair = solveSecretSantaMatching(
      remaining.map((p) => p.userId),
      activeRestrictions,
      prevMap,
      true
    );

    if (!repair.ok || !repair.assignments) {
      throw new AppError(
        409,
        'REPAIR_IMPOSSIBLE',
        repair.reason || 'Unable to repair assignments without violating participant restrictions.'
      );
    }

    const nextDrawVersion = (event.drawVersion || 1) + 1;
    const now = new Date().toISOString();
    const changedUsers = new Set<string>();
    const newAssignments: AssignmentRecord[] = [];

    for (const [giver, newRecipient] of repair.assignments.entries()) {
      const changed = prevMap.get(giver) !== newRecipient;
      if (changed) {
        changedUsers.add(giver);
      }
      newAssignments.push({
        eventId,
        giverUserId: giver,
        recipientUserId: newRecipient,
        drawVersion: nextDrawVersion,
        assignmentUpdated: changed,
        createdAt: now,
      });
    }

    const activities = [
      makeActivity(
        eventId,
        'PARTICIPANT_WITHDREW',
        'Participant withdrew',
        `${participant.name} withdrew from ${event.name}.`
      ),
      makeActivity(
        eventId,
        'ASSIGNMENT_UPDATED',
        `Assignments repaired (Version ${nextDrawVersion})`,
        'Affected participants were notified while preserving unaffected matches.'
      ),
    ];

    const notifications: NotificationRecord[] = [];
    for (const uid of changedUsers) {
      notifications.push(
        makeNotification(uid, {
          eventId,
          type: 'ASSIGNMENT_UPDATE',
          title: `Assignment updated — ${event.name}`,
          message: `Draw version ${nextDrawVersion} is ready after a participant withdrawal. Please reveal your updated parcel.`,
        })
      );
    }
    notifications.push(
      makeNotification(event.organiserId, {
        eventId,
        type: 'WITHDRAWAL',
        title: `Guest withdrew from ${event.name}`,
        message: `${participant.name} left the event. The service updated affected assignments (Draw version ${nextDrawVersion}).`,
      })
    );

    await this.repo.commitPostDrawWithdrawalTransaction({
      eventId,
      withdrawnUserId: caller.userId,
      expectedDrawVersion: event.drawVersion,
      nextDrawVersion,
      remainingCount: remaining.length,
      assignments: newAssignments,
      activities,
      notifications,
    });

    return {
      success: true,
      repairedAssignments: true,
      message: `You have withdrawn from ${event.name}. Affected assignments were safely updated by the service.`,
    };
  }

  // ---- RESTRICTIONS ----

  public async getMyRestrictions(
    caller: CallerIdentity,
    eventId: string
  ): Promise<RestrictionRecord[]> {
    await this.requireMember(caller, eventId);
    return this.repo.getRestrictionsByBlocker(eventId, caller.userId);
  }

  public async addRestriction(
    caller: CallerIdentity,
    eventId: string,
    blockedUserId: string
  ): Promise<RestrictionRecord> {
    const { event } = await this.requireMember(caller, eventId);
    if (event.status === 'DRAW_COMPLETED' || event.status === 'EXCHANGE_COMPLETED') {
      throw new AppError(
        409,
        'DRAW_LOCKED',
        'Restrictions cannot be changed after the draw is completed.'
      );
    }
    if (!blockedUserId || blockedUserId === caller.userId) {
      throw new AppError(
        400,
        'SELF_RESTRICTION',
        'You cannot add a restriction for yourself (you are never assigned to yourself).'
      );
    }

    const target = await this.repo.getParticipant(eventId, blockedUserId);
    if (!target || target.status !== 'ACTIVE') {
      throw new AppError(
        404,
        'PARTICIPANT_NOT_FOUND',
        'Selected person is not an active participant in this event.'
      );
    }

    const existing = await this.repo.getRestrictionsByBlocker(eventId, caller.userId);
    if (existing.some((r) => r.blockedUserId === blockedUserId)) {
      throw new AppError(409, 'DUPLICATE_RESTRICTION', `You have already blocked ${target.name}.`);
    }

    const restriction: RestrictionRecord = {
      id: `res-${randomUUID().slice(0, 10)}`,
      eventId,
      blockerUserId: caller.userId,
      blockedUserId,
      blockedUserName: target.name,
      createdAt: new Date().toISOString(),
    };
    await this.repo.putRestriction(restriction);
    return restriction;
  }

  public async removeRestriction(
    caller: CallerIdentity,
    eventId: string,
    restrictionId: string
  ): Promise<void> {
    const { event } = await this.requireMember(caller, eventId);
    if (event.status === 'DRAW_COMPLETED' || event.status === 'EXCHANGE_COMPLETED') {
      throw new AppError(
        409,
        'DRAW_LOCKED',
        'Restrictions cannot be changed after the draw is completed.'
      );
    }
    const deleted = await this.repo.deleteRestrictionById(eventId, caller.userId, restrictionId);
    if (!deleted) {
      throw new AppError(
        404,
        'RESTRICTION_NOT_FOUND',
        'Restriction not found or you do not have permission to remove it.'
      );
    }
  }

  // ---- WISHLISTS ----

  private async ensureWishlist(
    eventId: string,
    userId: string,
    ownerName: string
  ): Promise<WishlistRecord> {
    const existing = await this.repo.getWishlist(eventId, userId);
    if (existing) return existing;
    return {
      id: `wl-${eventId}-${userId}`,
      eventId,
      ownerId: userId,
      ownerName,
      items: [],
      updatedAt: new Date().toISOString(),
    };
  }

  private assertWishlistEditable(event: EventRecord): void {
    const exchangeTime = new Date(event.exchangeDate).getTime();
    if (!Number.isNaN(exchangeTime) && Date.now() > exchangeTime) {
      throw new AppError(
        409,
        'WISHLIST_LOCKED',
        'The exchange date for this event has passed. This wishlist is now read-only.'
      );
    }
  }

  public async getMyWishlist(caller: CallerIdentity, eventId: string): Promise<WishlistRecord> {
    const { participant } = await this.requireMember(caller, eventId);
    return this.ensureWishlist(eventId, caller.userId, participant.name);
  }

  public async addWishlistItem(
    caller: CallerIdentity,
    eventId: string,
    data: WishlistItemInput
  ): Promise<WishlistItem> {
    const { event, participant } = await this.requireMember(caller, eventId);
    this.assertWishlistEditable(event);
    const name = data.name?.trim();
    if (!name) {
      throw new AppError(400, 'INVALID_INPUT', 'Wishlist item name is required.');
    }
    if (
      data.estimatedPrice !== undefined &&
      (Number.isNaN(data.estimatedPrice) || data.estimatedPrice < 0)
    ) {
      throw new AppError(400, 'INVALID_INPUT', 'Estimated price must be non-negative.');
    }

    const wl = await this.ensureWishlist(eventId, caller.userId, participant.name);
    const priority: WishlistPriority =
      data.priority && VALID_PRIORITIES.has(data.priority) ? data.priority : 'MEDIUM';

    const item: WishlistItem = {
      id: `wi-${randomUUID().slice(0, 10)}`,
      name,
      description: data.description?.trim() || undefined,
      productUrl: data.productUrl?.trim() || undefined,
      imageUrl: data.imageUrl?.trim() || undefined,
      estimatedPrice: data.estimatedPrice,
      priority,
      order: wl.items.length,
    };

    const updated: WishlistRecord = {
      ...wl,
      ownerName: participant.name,
      items: [...wl.items, item],
      updatedAt: new Date().toISOString(),
    };
    const activity = makeActivity(
      eventId,
      'WISHLIST_UPDATED',
      'Wishlist updated',
      `${participant.name} updated their gift wishlist.`
    );
    await this.repo.putWishlist(updated, activity);
    return item;
  }

  public async updateWishlistItem(
    caller: CallerIdentity,
    eventId: string,
    itemId: string,
    data: WishlistItemInput
  ): Promise<WishlistItem> {
    const { event, participant } = await this.requireMember(caller, eventId);
    this.assertWishlistEditable(event);
    const name = data.name?.trim();
    if (!name) {
      throw new AppError(400, 'INVALID_INPUT', 'Wishlist item name is required.');
    }
    if (
      data.estimatedPrice !== undefined &&
      (Number.isNaN(data.estimatedPrice) || data.estimatedPrice < 0)
    ) {
      throw new AppError(400, 'INVALID_INPUT', 'Estimated price must be non-negative.');
    }

    const wl = await this.ensureWishlist(eventId, caller.userId, participant.name);
    const idx = wl.items.findIndex((i) => i.id === itemId);
    if (idx === -1) {
      throw new AppError(404, 'ITEM_NOT_FOUND', 'Wishlist item not found.');
    }

    const current = wl.items[idx];
    const updatedItem: WishlistItem = {
      ...current,
      name,
      description: data.description?.trim() || undefined,
      productUrl: data.productUrl?.trim() || undefined,
      imageUrl: data.imageUrl?.trim() || undefined,
      estimatedPrice: data.estimatedPrice,
      priority:
        data.priority && VALID_PRIORITIES.has(data.priority) ? data.priority : current.priority,
    };

    const items = wl.items.slice();
    items[idx] = updatedItem;

    await this.repo.putWishlist({
      ...wl,
      ownerName: participant.name,
      items,
      updatedAt: new Date().toISOString(),
    });
    return updatedItem;
  }

  public async deleteWishlistItem(
    caller: CallerIdentity,
    eventId: string,
    itemId: string
  ): Promise<void> {
    const { event, participant } = await this.requireMember(caller, eventId);
    this.assertWishlistEditable(event);
    const wl = await this.ensureWishlist(eventId, caller.userId, participant.name);
    const remaining = wl.items.filter((i) => i.id !== itemId);
    if (remaining.length === wl.items.length) {
      throw new AppError(404, 'ITEM_NOT_FOUND', 'Wishlist item not found.');
    }
    const reindexed = remaining.map((it, index) => ({ ...it, order: index }));
    await this.repo.putWishlist({
      ...wl,
      ownerName: participant.name,
      items: reindexed,
      updatedAt: new Date().toISOString(),
    });
  }

  public async reorderWishlistItems(
    caller: CallerIdentity,
    eventId: string,
    orderedItemIds: string[]
  ): Promise<WishlistRecord> {
    const { event, participant } = await this.requireMember(caller, eventId);
    this.assertWishlistEditable(event);
    const wl = await this.ensureWishlist(eventId, caller.userId, participant.name);
    const byId = new Map(wl.items.map((i) => [i.id, i]));
    const reordered: WishlistItem[] = [];

    for (const id of orderedItemIds) {
      const found = byId.get(id);
      if (found) {
        reordered.push({ ...found, order: reordered.length });
        byId.delete(id);
      }
    }
    for (const leftover of byId.values()) {
      reordered.push({ ...leftover, order: reordered.length });
    }

    const updated: WishlistRecord = {
      ...wl,
      ownerName: participant.name,
      items: reordered,
      updatedAt: new Date().toISOString(),
    };
    await this.repo.putWishlist(updated);
    return updated;
  }

  public async getAssignedRecipientWishlist(
    caller: CallerIdentity,
    eventId: string
  ): Promise<WishlistRecord> {
    const { event } = await this.requireMember(caller, eventId);
    if (event.status !== 'DRAW_COMPLETED' && event.status !== 'EXCHANGE_COMPLETED') {
      throw new AppError(
        403,
        'WISHLIST_SEALED',
        'Recipient wishlists are sealed until the draw is completed.'
      );
    }

    const assignment = await this.repo.getAssignmentForGiver(eventId, caller.userId);
    if (!assignment) {
      throw new AppError(404, 'ASSIGNMENT_NOT_FOUND', 'No assignment found for your account.');
    }

    const [wishlist, recipientParticipant] = await Promise.all([
      this.repo.getWishlist(eventId, assignment.recipientUserId),
      this.repo.getParticipant(eventId, assignment.recipientUserId),
    ]);

    if (wishlist) return wishlist;
    return {
      id: `wl-${eventId}-${assignment.recipientUserId}`,
      eventId,
      ownerId: assignment.recipientUserId,
      ownerName: recipientParticipant?.name || 'Recipient',
      items: [],
      updatedAt: new Date().toISOString(),
    };
  }

  // ---- DRAW & PRIVATE ASSIGNMENT ----

  public async getDrawStatus(caller: CallerIdentity, eventId: string): Promise<DrawStatus> {
    const { event } = await this.requireMember(caller, eventId);
    const [participants, myAssignment] = await Promise.all([
      this.repo.getParticipants(eventId),
      this.repo.getAssignmentForGiver(eventId, caller.userId),
    ]);

    const activeCount = participants.filter((p) => p.status === 'ACTIVE').length;
    const minimumParticipants = 3;
    const registrationClosed = Boolean(event.registrationClosed);
    const hasAlreadyDrawn =
      event.status === 'DRAW_COMPLETED' || event.status === 'EXCHANGE_COMPLETED';

    const issues: string[] = [];
    if (activeCount < minimumParticipants) {
      issues.push(
        `Need at least ${minimumParticipants} active participants (currently ${activeCount}).`
      );
    }
    if (!registrationClosed && !hasAlreadyDrawn) {
      issues.push('Registration must be closed before starting the draw.');
    }

    return {
      eventId,
      status: event.status,
      drawVersion: event.drawVersion || 0,
      hasAssignmentForCurrentUser: Boolean(myAssignment),
      assignmentUpdated: Boolean(myAssignment?.assignmentUpdated),
      readiness: {
        canStartDraw: issues.length === 0 && !hasAlreadyDrawn,
        participantCount: activeCount,
        minimumParticipants,
        registrationClosed,
        hasAlreadyDrawn,
        issues,
      },
    };
  }

  public async startDraw(caller: CallerIdentity, eventId: string): Promise<DrawResult> {
    const { event, participant } = await this.requireMember(caller, eventId);
    if (participant.role !== 'ORGANISER' || event.organiserId !== caller.userId) {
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

    const participants = await this.repo.getParticipants(eventId);
    const active = participants.filter((p) => p.status === 'ACTIVE');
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

    const restrictions = await this.repo.getAllRestrictions(eventId);
    const solved = solveSecretSantaMatching(
      active.map((p) => p.userId),
      restrictions
    );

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

    const nextDrawVersion = (event.drawVersion || 0) + 1;
    const now = new Date().toISOString();
    const assignments: AssignmentRecord[] = Array.from(solved.assignments.entries()).map(
      ([giverUserId, recipientUserId]) => ({
        eventId,
        giverUserId,
        recipientUserId,
        drawVersion: nextDrawVersion,
        assignmentUpdated: false,
        createdAt: now,
      })
    );

    const activity = makeActivity(
      eventId,
      'DRAW_COMPLETED',
      `Draw completed (Version ${nextDrawVersion})`,
      `All ${active.length} participants were matched privately.`
    );

    const notifications = active.map((p) =>
      makeNotification(p.userId, {
        eventId,
        type: 'DRAW',
        title: `Your parcel is sealed — ${event.name}`,
        message: 'The draw is complete. Open your private parcel to see who you are gifting.',
      })
    );

    await this.repo.commitDrawTransaction({
      eventId,
      expectedDrawVersion: event.drawVersion,
      nextDrawVersion,
      assignments,
      activity,
      notifications,
    });

    return {
      success: true,
      eventId,
      drawVersion: nextDrawVersion,
      message: `Draw completed! All ${active.length} parcels are sealed and ready to reveal.`,
    };
  }

  public async getMyAssignment(
    caller: CallerIdentity,
    eventId: string
  ): Promise<MyAssignment | null> {
    const { event } = await this.requireMember(caller, eventId);
    if (event.status !== 'DRAW_COMPLETED' && event.status !== 'EXCHANGE_COMPLETED') {
      return null;
    }

    const assignment = await this.repo.getAssignmentForGiver(eventId, caller.userId);
    if (!assignment) {
      return null;
    }

    const [recipientProfile, recipientParticipant] = await Promise.all([
      this.repo.getUserProfile(assignment.recipientUserId),
      this.repo.getParticipant(eventId, assignment.recipientUserId),
    ]);

    const name = recipientProfile?.name || recipientParticipant?.name;
    if (!name) {
      return null;
    }

    return {
      eventId: event.id,
      eventName: event.name,
      drawVersion: assignment.drawVersion || event.drawVersion || 1,
      assignmentUpdated: assignment.assignmentUpdated,
      budget: event.budget,
      budgetMin: event.budgetMin,
      currency: event.currency,
      exchangeDate: event.exchangeDate,
      registrationDeadline: event.registrationDeadline,
      recipient: {
        id: assignment.recipientUserId,
        name,
        city: recipientProfile?.city || recipientParticipant?.city,
        email: recipientProfile?.email,
        avatarUrl: recipientProfile?.avatarUrl || recipientParticipant?.avatarUrl,
      },
    };
  }

  // ---- NOTIFICATIONS ----

  public async getNotifications(caller: CallerIdentity): Promise<NotificationRecord[]> {
    await this.ensureUserProfile(caller);
    return this.repo.getNotifications(caller.userId);
  }

  public async markNotificationRead(
    caller: CallerIdentity,
    notificationId: string
  ): Promise<void> {
    await this.repo.markNotificationRead(caller.userId, notificationId);
  }

  public async markAllNotificationsRead(caller: CallerIdentity): Promise<void> {
    await this.repo.markAllNotificationsRead(caller.userId);
  }
}
