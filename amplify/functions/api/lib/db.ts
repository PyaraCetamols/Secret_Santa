import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  BatchGetCommand,
  BatchWriteCommand,
  DeleteCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  TransactWriteCommand,
} from '@aws-sdk/lib-dynamodb';
import { AppError, isConditionalCheckFailed } from './errors';
import type {
  ActivityItem,
  AssignmentRecord,
  EventRecord,
  EventStatus,
  NotificationRecord,
  ParticipantRecord,
  RestrictionRecord,
  UserProfile,
  WishlistItem,
  WishlistRecord,
} from './types';

export interface InviteRecord {
  inviteCode: string;
  eventId: string;
  createdAt: string;
}

export interface SecretSantaRepository {
  getUserProfile(userId: string): Promise<UserProfile | null>;
  upsertUserProfile(profile: UserProfile): Promise<void>;

  getEventsForUser(userId: string): Promise<EventRecord[]>;
  getEventById(eventId: string): Promise<EventRecord | null>;
  getEventIdByInviteCode(inviteCode: string): Promise<string | null>;

  createEventTransaction(params: {
    event: EventRecord;
    organiserParticipant: ParticipantRecord;
    activity: ActivityItem;
  }): Promise<void>;

  updateEvent(
    eventId: string,
    updates: Partial<EventRecord>,
    activity: ActivityItem
  ): Promise<EventRecord>;

  joinEventTransaction(params: {
    eventId: string;
    participant: ParticipantRecord;
    openRegistrationIfDraft: boolean;
    activity: ActivityItem;
    organiserNotification?: NotificationRecord;
  }): Promise<EventRecord>;

  getParticipants(eventId: string): Promise<ParticipantRecord[]>;
  getParticipant(eventId: string, userId: string): Promise<ParticipantRecord | null>;

  removeParticipantPreDraw(params: {
    eventId: string;
    userId: string;
    activity: ActivityItem;
  }): Promise<void>;

  getRestrictionsByBlocker(eventId: string, blockerUserId: string): Promise<RestrictionRecord[]>;
  getAllRestrictions(eventId: string): Promise<RestrictionRecord[]>;
  putRestriction(restriction: RestrictionRecord): Promise<void>;
  deleteRestrictionById(
    eventId: string,
    blockerUserId: string,
    restrictionId: string
  ): Promise<boolean>;

  getWishlist(eventId: string, ownerId: string): Promise<WishlistRecord | null>;
  putWishlist(wishlist: WishlistRecord, activity?: ActivityItem): Promise<void>;

  /**
   * STRICT PRIVACY: Single-item lookup for the caller's own assignment only.
   */
  getAssignmentForGiver(eventId: string, giverUserId: string): Promise<AssignmentRecord | null>;

  /**
   * Internal server-only lookup used exclusively during post-draw withdrawal repair.
   * Never exposed via any API endpoint.
   */
  getAllAssignmentsInternal(eventId: string): Promise<AssignmentRecord[]>;

  commitDrawTransaction(params: {
    eventId: string;
    expectedDrawVersion: number;
    nextDrawVersion: number;
    assignments: AssignmentRecord[];
    activity: ActivityItem;
    notifications: NotificationRecord[];
  }): Promise<void>;

  commitPostDrawWithdrawalTransaction(params: {
    eventId: string;
    withdrawnUserId: string;
    expectedDrawVersion: number;
    nextDrawVersion: number;
    remainingCount: number;
    assignments: AssignmentRecord[];
    activities: ActivityItem[];
    notifications: NotificationRecord[];
  }): Promise<void>;

  getActivityLog(eventId: string): Promise<ActivityItem[]>;

  getNotifications(userId: string): Promise<NotificationRecord[]>;
  markNotificationRead(userId: string, notificationId: string): Promise<void>;
  markAllNotificationsRead(userId: string): Promise<void>;
}

const pkUser = (userId: string) => `USER#${userId}`;
const pkEvent = (eventId: string) => `EVENT#${eventId}`;
const pkInvite = (code: string) => `INVITE#${code.toUpperCase()}`;

export class DynamoDbSecretSantaRepository implements SecretSantaRepository {
  private readonly doc: DynamoDBDocumentClient;
  private readonly tableName: string;

  constructor(tableName: string, client?: DynamoDBDocumentClient) {
    this.tableName = tableName;
    if (client) {
      this.doc = client;
    } else {
      const raw = new DynamoDBClient({});
      this.doc = DynamoDBDocumentClient.from(raw, {
        marshallOptions: { removeUndefinedValues: true },
      });
    }
  }

  async getUserProfile(userId: string): Promise<UserProfile | null> {
    const res = await this.doc.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { PK: pkUser(userId), SK: 'PROFILE' },
      })
    );
    return (res.Item?.data as UserProfile | undefined) ?? null;
  }

  async upsertUserProfile(profile: UserProfile): Promise<void> {
    await this.doc.send(
      new PutCommand({
        TableName: this.tableName,
        Item: {
          PK: pkUser(profile.id),
          SK: 'PROFILE',
          entityType: 'USER',
          data: profile,
        },
      })
    );
  }

  async getEventsForUser(userId: string): Promise<EventRecord[]> {
    const linksRes = await this.doc.send(
      new QueryCommand({
        TableName: this.tableName,
        KeyConditionExpression: 'PK = :pk AND begins_with(SK, :prefix)',
        ExpressionAttributeValues: {
          ':pk': pkUser(userId),
          ':prefix': 'EVENT#',
        },
      })
    );

    const activeEventIds = (linksRes.Items ?? [])
      .filter((item) => item.status === 'ACTIVE')
      .map((item) => item.eventId as string);

    if (activeEventIds.length === 0) return [];

    const events: EventRecord[] = [];
    for (let i = 0; i < activeEventIds.length; i += 100) {
      const chunk = activeEventIds.slice(i, i + 100);
      const batch = await this.doc.send(
        new BatchGetCommand({
          RequestItems: {
            [this.tableName]: {
              Keys: chunk.map((id) => ({ PK: pkEvent(id), SK: 'METADATA' })),
            },
          },
        })
      );
      const items = batch.Responses?.[this.tableName] ?? [];
      for (const item of items) {
        if (item.data) {
          events.push(item.data as EventRecord);
        }
      }
    }

    return events.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async getEventById(eventId: string): Promise<EventRecord | null> {
    const res = await this.doc.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { PK: pkEvent(eventId), SK: 'METADATA' },
      })
    );
    return (res.Item?.data as EventRecord | undefined) ?? null;
  }

  async getEventIdByInviteCode(inviteCode: string): Promise<string | null> {
    const res = await this.doc.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { PK: pkInvite(inviteCode), SK: 'METADATA' },
      })
    );
    return (res.Item?.eventId as string | undefined) ?? null;
  }

  async createEventTransaction(params: {
    event: EventRecord;
    organiserParticipant: ParticipantRecord;
    activity: ActivityItem;
  }): Promise<void> {
    const { event, organiserParticipant, activity } = params;
    try {
      await this.doc.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Put: {
                TableName: this.tableName,
                Item: {
                  PK: pkEvent(event.id),
                  SK: 'METADATA',
                  entityType: 'EVENT',
                  status: event.status,
                  drawVersion: event.drawVersion,
                  registrationClosed: Boolean(event.registrationClosed),
                  data: event,
                },
                ConditionExpression: 'attribute_not_exists(PK)',
              },
            },
            {
              Put: {
                TableName: this.tableName,
                Item: {
                  PK: pkInvite(event.inviteCode),
                  SK: 'METADATA',
                  entityType: 'INVITE',
                  eventId: event.id,
                  createdAt: event.createdAt,
                },
                ConditionExpression: 'attribute_not_exists(PK)',
              },
            },
            {
              Put: {
                TableName: this.tableName,
                Item: {
                  PK: pkEvent(event.id),
                  SK: `PARTICIPANT#${organiserParticipant.userId}`,
                  entityType: 'PARTICIPANT',
                  status: organiserParticipant.status,
                  data: organiserParticipant,
                },
              },
            },
            {
              Put: {
                TableName: this.tableName,
                Item: {
                  PK: pkUser(organiserParticipant.userId),
                  SK: `EVENT#${event.id}`,
                  entityType: 'USER_EVENT',
                  eventId: event.id,
                  role: organiserParticipant.role,
                  status: organiserParticipant.status,
                  joinedAt: organiserParticipant.joinedAt,
                },
              },
            },
            {
              Put: {
                TableName: this.tableName,
                Item: {
                  PK: pkEvent(event.id),
                  SK: `ACTIVITY#${activity.createdAt}#${activity.id}`,
                  entityType: 'ACTIVITY',
                  data: activity,
                },
              },
            },
          ],
        })
      );
    } catch (err) {
      if (isConditionalCheckFailed(err)) {
        throw new AppError(409, 'CONFLICT', 'Event or invite code already exists.');
      }
      throw err;
    }
  }

  async updateEvent(
    eventId: string,
    updates: Partial<EventRecord>,
    activity: ActivityItem
  ): Promise<EventRecord> {
    const existing = await this.getEventById(eventId);
    if (!existing) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }
    const merged: EventRecord = { ...existing, ...updates };
    try {
      await this.doc.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Put: {
                TableName: this.tableName,
                Item: {
                  PK: pkEvent(eventId),
                  SK: 'METADATA',
                  entityType: 'EVENT',
                  status: merged.status,
                  drawVersion: merged.drawVersion,
                  registrationClosed: Boolean(merged.registrationClosed),
                  data: merged,
                },
                ConditionExpression: '#st = :expectedStatus AND drawVersion = :expectedVersion',
                ExpressionAttributeNames: { '#st': 'status' },
                ExpressionAttributeValues: {
                  ':expectedStatus': existing.status,
                  ':expectedVersion': existing.drawVersion,
                },
              },
            },
            {
              Put: {
                TableName: this.tableName,
                Item: {
                  PK: pkEvent(eventId),
                  SK: `ACTIVITY#${activity.createdAt}#${activity.id}`,
                  entityType: 'ACTIVITY',
                  data: activity,
                },
              },
            },
          ],
        })
      );
    } catch (err) {
      if (isConditionalCheckFailed(err)) {
        throw new AppError(409, 'CONFLICT', 'Event was modified concurrently. Please retry.');
      }
      throw err;
    }
    return merged;
  }

  async joinEventTransaction(params: {
    eventId: string;
    participant: ParticipantRecord;
    openRegistrationIfDraft: boolean;
    activity: ActivityItem;
    organiserNotification?: NotificationRecord;
  }): Promise<EventRecord> {
    const { eventId, participant, activity, organiserNotification } = params;
    const current = await this.getEventById(eventId);
    if (!current) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }

    const nextStatus: EventStatus =
      current.status === 'DRAFT' && params.openRegistrationIfDraft
        ? 'REGISTRATION_OPEN'
        : current.status;
    const updated: EventRecord = {
      ...current,
      status: nextStatus,
      participantCount: current.participantCount + 1,
    };

    try {
      await this.doc.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Put: {
                TableName: this.tableName,
                Item: {
                  PK: pkEvent(eventId),
                  SK: `PARTICIPANT#${participant.userId}`,
                  entityType: 'PARTICIPANT',
                  status: participant.status,
                  data: participant,
                },
              },
            },
            {
              Put: {
                TableName: this.tableName,
                Item: {
                  PK: pkUser(participant.userId),
                  SK: `EVENT#${eventId}`,
                  entityType: 'USER_EVENT',
                  eventId,
                  role: participant.role,
                  status: participant.status,
                  joinedAt: participant.joinedAt,
                },
              },
            },
            {
              Put: {
                TableName: this.tableName,
                Item: {
                  PK: pkEvent(eventId),
                  SK: 'METADATA',
                  entityType: 'EVENT',
                  status: updated.status,
                  drawVersion: updated.drawVersion,
                  registrationClosed: Boolean(updated.registrationClosed),
                  data: updated,
                },
                ConditionExpression:
                  '(#st = :draft OR #st = :open) AND (attribute_not_exists(registrationClosed) OR registrationClosed = :false) AND drawVersion = :expectedVersion',
                ExpressionAttributeNames: { '#st': 'status' },
                ExpressionAttributeValues: {
                  ':draft': 'DRAFT',
                  ':open': 'REGISTRATION_OPEN',
                  ':false': false,
                  ':expectedVersion': current.drawVersion,
                },
              },
            },
            {
              Put: {
                TableName: this.tableName,
                Item: {
                  PK: pkEvent(eventId),
                  SK: `ACTIVITY#${activity.createdAt}#${activity.id}`,
                  entityType: 'ACTIVITY',
                  data: activity,
                },
              },
            },
          ],
        })
      );
    } catch (err) {
      if (isConditionalCheckFailed(err)) {
        throw new AppError(
          409,
          'REGISTRATION_CLOSED',
          'Registration is closed or the draw has already started.'
        );
      }
      throw err;
    }

    if (organiserNotification) {
      await this.writeNotifications([organiserNotification]);
    }
    return updated;
  }

  async getParticipants(eventId: string): Promise<ParticipantRecord[]> {
    const res = await this.doc.send(
      new QueryCommand({
        TableName: this.tableName,
        KeyConditionExpression: 'PK = :pk AND begins_with(SK, :prefix)',
        ExpressionAttributeValues: {
          ':pk': pkEvent(eventId),
          ':prefix': 'PARTICIPANT#',
        },
      })
    );
    return (res.Items ?? [])
      .map((item) => item.data as ParticipantRecord)
      .sort((a, b) => new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime());
  }

  async getParticipant(eventId: string, userId: string): Promise<ParticipantRecord | null> {
    const res = await this.doc.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { PK: pkEvent(eventId), SK: `PARTICIPANT#${userId}` },
      })
    );
    return (res.Item?.data as ParticipantRecord | undefined) ?? null;
  }

  async removeParticipantPreDraw(params: {
    eventId: string;
    userId: string;
    activity: ActivityItem;
  }): Promise<void> {
    const { eventId, userId, activity } = params;
    const [event, participant] = await Promise.all([
      this.getEventById(eventId),
      this.getParticipant(eventId, userId),
    ]);
    if (!event || !participant || participant.status !== 'ACTIVE') {
      throw new AppError(404, 'PARTICIPANT_NOT_FOUND', 'Active participant not found.');
    }
    const updatedEvent: EventRecord = {
      ...event,
      participantCount: Math.max(0, event.participantCount - 1),
    };
    const updatedParticipant: ParticipantRecord = {
      ...participant,
      status: 'WITHDRAWN',
    };

    try {
      await this.doc.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Put: {
                TableName: this.tableName,
                Item: {
                  PK: pkEvent(eventId),
                  SK: `PARTICIPANT#${userId}`,
                  entityType: 'PARTICIPANT',
                  status: 'WITHDRAWN',
                  data: updatedParticipant,
                },
                ConditionExpression: '#st = :active',
                ExpressionAttributeNames: { '#st': 'status' },
                ExpressionAttributeValues: { ':active': 'ACTIVE' },
              },
            },
            {
              Update: {
                TableName: this.tableName,
                Key: { PK: pkUser(userId), SK: `EVENT#${eventId}` },
                UpdateExpression: 'SET #st = :withdrawn',
                ExpressionAttributeNames: { '#st': 'status' },
                ExpressionAttributeValues: { ':withdrawn': 'WITHDRAWN' },
              },
            },
            {
              Put: {
                TableName: this.tableName,
                Item: {
                  PK: pkEvent(eventId),
                  SK: 'METADATA',
                  entityType: 'EVENT',
                  status: updatedEvent.status,
                  drawVersion: updatedEvent.drawVersion,
                  registrationClosed: Boolean(updatedEvent.registrationClosed),
                  data: updatedEvent,
                },
                ConditionExpression: '(#st = :draft OR #st = :open) AND drawVersion = :expectedVersion',
                ExpressionAttributeNames: { '#st': 'status' },
                ExpressionAttributeValues: {
                  ':draft': 'DRAFT',
                  ':open': 'REGISTRATION_OPEN',
                  ':expectedVersion': event.drawVersion,
                },
              },
            },
            {
              Put: {
                TableName: this.tableName,
                Item: {
                  PK: pkEvent(eventId),
                  SK: `ACTIVITY#${activity.createdAt}#${activity.id}`,
                  entityType: 'ACTIVITY',
                  data: activity,
                },
              },
            },
          ],
        })
      );
    } catch (err) {
      if (isConditionalCheckFailed(err)) {
        throw new AppError(409, 'CONFLICT', 'Could not update participant due to concurrent change.');
      }
      throw err;
    }
  }

  async getRestrictionsByBlocker(
    eventId: string,
    blockerUserId: string
  ): Promise<RestrictionRecord[]> {
    const res = await this.doc.send(
      new QueryCommand({
        TableName: this.tableName,
        KeyConditionExpression: 'PK = :pk AND begins_with(SK, :prefix)',
        ExpressionAttributeValues: {
          ':pk': pkEvent(eventId),
          ':prefix': `RESTRICTION#${blockerUserId}#`,
        },
      })
    );
    return (res.Items ?? []).map((item) => item.data as RestrictionRecord);
  }

  async getAllRestrictions(eventId: string): Promise<RestrictionRecord[]> {
    const res = await this.doc.send(
      new QueryCommand({
        TableName: this.tableName,
        KeyConditionExpression: 'PK = :pk AND begins_with(SK, :prefix)',
        ExpressionAttributeValues: {
          ':pk': pkEvent(eventId),
          ':prefix': 'RESTRICTION#',
        },
      })
    );
    return (res.Items ?? []).map((item) => item.data as RestrictionRecord);
  }

  async putRestriction(restriction: RestrictionRecord): Promise<void> {
    try {
      await this.doc.send(
        new PutCommand({
          TableName: this.tableName,
          Item: {
            PK: pkEvent(restriction.eventId),
            SK: `RESTRICTION#${restriction.blockerUserId}#${restriction.blockedUserId}`,
            entityType: 'RESTRICTION',
            restrictionId: restriction.id,
            data: restriction,
          },
          ConditionExpression: 'attribute_not_exists(SK)',
        })
      );
    } catch (err) {
      if (isConditionalCheckFailed(err)) {
        throw new AppError(409, 'DUPLICATE_RESTRICTION', 'This restriction already exists.');
      }
      throw err;
    }
  }

  async deleteRestrictionById(
    eventId: string,
    blockerUserId: string,
    restrictionId: string
  ): Promise<boolean> {
    const mine = await this.getRestrictionsByBlocker(eventId, blockerUserId);
    const target = mine.find((r) => r.id === restrictionId);
    if (!target) return false;
    await this.doc.send(
      new DeleteCommand({
        TableName: this.tableName,
        Key: {
          PK: pkEvent(eventId),
          SK: `RESTRICTION#${blockerUserId}#${target.blockedUserId}`,
        },
      })
    );
    return true;
  }

  async getWishlist(eventId: string, ownerId: string): Promise<WishlistRecord | null> {
    const res = await this.doc.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { PK: pkEvent(eventId), SK: `WISHLIST#${ownerId}` },
      })
    );
    return (res.Item?.data as WishlistRecord | undefined) ?? null;
  }

  async putWishlist(wishlist: WishlistRecord, activity?: ActivityItem): Promise<void> {
    if (!activity) {
      await this.doc.send(
        new PutCommand({
          TableName: this.tableName,
          Item: {
            PK: pkEvent(wishlist.eventId),
            SK: `WISHLIST#${wishlist.ownerId}`,
            entityType: 'WISHLIST',
            data: wishlist,
          },
        })
      );
      return;
    }

    await this.doc.send(
      new TransactWriteCommand({
        TransactItems: [
          {
            Put: {
              TableName: this.tableName,
              Item: {
                PK: pkEvent(wishlist.eventId),
                SK: `WISHLIST#${wishlist.ownerId}`,
                entityType: 'WISHLIST',
                data: wishlist,
              },
            },
          },
          {
            Put: {
              TableName: this.tableName,
              Item: {
                PK: pkEvent(wishlist.eventId),
                SK: `ACTIVITY#${activity.createdAt}#${activity.id}`,
                entityType: 'ACTIVITY',
                data: activity,
              },
            },
          },
        ],
      })
    );
  }

  async getAssignmentForGiver(
    eventId: string,
    giverUserId: string
  ): Promise<AssignmentRecord | null> {
    const res = await this.doc.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { PK: pkEvent(eventId), SK: `ASSIGNMENT#${giverUserId}` },
      })
    );
    return (res.Item?.data as AssignmentRecord | undefined) ?? null;
  }

  async getAllAssignmentsInternal(eventId: string): Promise<AssignmentRecord[]> {
    const res = await this.doc.send(
      new QueryCommand({
        TableName: this.tableName,
        KeyConditionExpression: 'PK = :pk AND begins_with(SK, :prefix)',
        ExpressionAttributeValues: {
          ':pk': pkEvent(eventId),
          ':prefix': 'ASSIGNMENT#',
        },
      })
    );
    return (res.Items ?? []).map((item) => item.data as AssignmentRecord);
  }

  async commitDrawTransaction(params: {
    eventId: string;
    expectedDrawVersion: number;
    nextDrawVersion: number;
    assignments: AssignmentRecord[];
    activity: ActivityItem;
    notifications: NotificationRecord[];
  }): Promise<void> {
    const { eventId, expectedDrawVersion, nextDrawVersion, assignments, activity, notifications } =
      params;
    const event = await this.getEventById(eventId);
    if (!event) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }
    const updatedEvent: EventRecord = {
      ...event,
      status: 'DRAW_COMPLETED',
      drawVersion: nextDrawVersion,
    };

    try {
      await this.doc.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Put: {
                TableName: this.tableName,
                Item: {
                  PK: pkEvent(eventId),
                  SK: 'METADATA',
                  entityType: 'EVENT',
                  status: 'DRAW_COMPLETED',
                  drawVersion: nextDrawVersion,
                  registrationClosed: Boolean(updatedEvent.registrationClosed),
                  data: updatedEvent,
                },
                ConditionExpression:
                  '(#st = :draft OR #st = :open) AND registrationClosed = :true AND drawVersion = :expectedVersion',
                ExpressionAttributeNames: { '#st': 'status' },
                ExpressionAttributeValues: {
                  ':draft': 'DRAFT',
                  ':open': 'REGISTRATION_OPEN',
                  ':true': true,
                  ':expectedVersion': expectedDrawVersion,
                },
              },
            },
            {
              Put: {
                TableName: this.tableName,
                Item: {
                  PK: pkEvent(eventId),
                  SK: `ACTIVITY#${activity.createdAt}#${activity.id}`,
                  entityType: 'ACTIVITY',
                  data: activity,
                },
              },
            },
            ...assignments.map((a) => ({
              Put: {
                TableName: this.tableName,
                Item: {
                  PK: pkEvent(eventId),
                  SK: `ASSIGNMENT#${a.giverUserId}`,
                  entityType: 'ASSIGNMENT',
                  data: a,
                },
              },
            })),
          ],
        })
      );
    } catch (err) {
      if (isConditionalCheckFailed(err)) {
        throw new AppError(
          409,
          'CONFLICT',
          'Draw state changed concurrently. Please refresh and try again.'
        );
      }
      throw err;
    }

    await this.writeNotifications(notifications);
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
    const {
      eventId,
      withdrawnUserId,
      expectedDrawVersion,
      nextDrawVersion,
      remainingCount,
      assignments,
      activities,
      notifications,
    } = params;

    const [event, participant] = await Promise.all([
      this.getEventById(eventId),
      this.getParticipant(eventId, withdrawnUserId),
    ]);
    if (!event || !participant) {
      throw new AppError(404, 'NOT_FOUND', 'Event or participant not found.');
    }

    const updatedEvent: EventRecord = {
      ...event,
      participantCount: remainingCount,
      drawVersion: nextDrawVersion,
    };
    const updatedParticipant: ParticipantRecord = {
      ...participant,
      status: 'WITHDRAWN',
    };

    try {
      await this.doc.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Put: {
                TableName: this.tableName,
                Item: {
                  PK: pkEvent(eventId),
                  SK: 'METADATA',
                  entityType: 'EVENT',
                  status: 'DRAW_COMPLETED',
                  drawVersion: nextDrawVersion,
                  registrationClosed: Boolean(updatedEvent.registrationClosed),
                  data: updatedEvent,
                },
                ConditionExpression: '#st = :drawCompleted AND drawVersion = :expectedVersion',
                ExpressionAttributeNames: { '#st': 'status' },
                ExpressionAttributeValues: {
                  ':drawCompleted': 'DRAW_COMPLETED',
                  ':expectedVersion': expectedDrawVersion,
                },
              },
            },
            {
              Put: {
                TableName: this.tableName,
                Item: {
                  PK: pkEvent(eventId),
                  SK: `PARTICIPANT#${withdrawnUserId}`,
                  entityType: 'PARTICIPANT',
                  status: 'WITHDRAWN',
                  data: updatedParticipant,
                },
                ConditionExpression: '#st = :active',
                ExpressionAttributeNames: { '#st': 'status' },
                ExpressionAttributeValues: { ':active': 'ACTIVE' },
              },
            },
            {
              Update: {
                TableName: this.tableName,
                Key: { PK: pkUser(withdrawnUserId), SK: `EVENT#${eventId}` },
                UpdateExpression: 'SET #st = :withdrawn',
                ExpressionAttributeNames: { '#st': 'status' },
                ExpressionAttributeValues: { ':withdrawn': 'WITHDRAWN' },
              },
            },
            {
              Delete: {
                TableName: this.tableName,
                Key: { PK: pkEvent(eventId), SK: `ASSIGNMENT#${withdrawnUserId}` },
              },
            },
            ...assignments.map((a) => ({
              Put: {
                TableName: this.tableName,
                Item: {
                  PK: pkEvent(eventId),
                  SK: `ASSIGNMENT#${a.giverUserId}`,
                  entityType: 'ASSIGNMENT',
                  data: a,
                },
              },
            })),
            ...activities.map((act) => ({
              Put: {
                TableName: this.tableName,
                Item: {
                  PK: pkEvent(eventId),
                  SK: `ACTIVITY#${act.createdAt}#${act.id}`,
                  entityType: 'ACTIVITY',
                  data: act,
                },
              },
            })),
          ],
        })
      );
    } catch (err) {
      if (isConditionalCheckFailed(err)) {
        throw new AppError(
          409,
          'CONFLICT',
          'Another withdrawal or draw change occurred simultaneously. Please retry.'
        );
      }
      throw err;
    }

    await this.writeNotifications(notifications);
  }

  async getActivityLog(eventId: string): Promise<ActivityItem[]> {
    const res = await this.doc.send(
      new QueryCommand({
        TableName: this.tableName,
        KeyConditionExpression: 'PK = :pk AND begins_with(SK, :prefix)',
        ExpressionAttributeValues: {
          ':pk': pkEvent(eventId),
          ':prefix': 'ACTIVITY#',
        },
        ScanIndexForward: false,
      })
    );
    return (res.Items ?? []).map((item) => item.data as ActivityItem);
  }

  async getNotifications(userId: string): Promise<NotificationRecord[]> {
    const res = await this.doc.send(
      new QueryCommand({
        TableName: this.tableName,
        KeyConditionExpression: 'PK = :pk AND begins_with(SK, :prefix)',
        ExpressionAttributeValues: {
          ':pk': pkUser(userId),
          ':prefix': 'NOTIF#',
        },
        ScanIndexForward: false,
      })
    );
    return (res.Items ?? []).map((item) => item.data as NotificationRecord);
  }

  async markNotificationRead(userId: string, notificationId: string): Promise<void> {
    const all = await this.getNotifications(userId);
    const target = all.find((n) => n.id === notificationId);
    if (!target || target.read) return;
    const updated: NotificationRecord = { ...target, read: true };
    await this.doc.send(
      new PutCommand({
        TableName: this.tableName,
        Item: {
          PK: pkUser(userId),
          SK: `NOTIF#${target.createdAt}#${target.id}`,
          entityType: 'NOTIFICATION',
          data: updated,
        },
      })
    );
  }

  async markAllNotificationsRead(userId: string): Promise<void> {
    const all = await this.getNotifications(userId);
    const unread = all.filter((n) => !n.read);
    if (unread.length === 0) return;
    await this.writeNotifications(unread.map((n) => ({ ...n, read: true })));
  }

  private async writeNotifications(notifications: NotificationRecord[]): Promise<void> {
    if (notifications.length === 0) return;
    for (let i = 0; i < notifications.length; i += 25) {
      const chunk = notifications.slice(i, i + 25);
      await this.doc.send(
        new BatchWriteCommand({
          RequestItems: {
            [this.tableName]: chunk.map((n) => ({
              PutRequest: {
                Item: {
                  PK: pkUser(n.userId),
                  SK: `NOTIF#${n.createdAt}#${n.id}`,
                  entityType: 'NOTIFICATION',
                  data: n,
                },
              },
            })),
          },
        })
      );
    }
  }
}

export type WishlistItemRecord = WishlistItem;
