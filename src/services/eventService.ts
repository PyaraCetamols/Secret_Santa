import { mockDb } from '../mocks/mockServerDb';
import type { EventService } from './contracts';

export const eventService: EventService = {
  getEvents: () => mockDb.getEvents(),
  getEvent: (eventId) => mockDb.getEvent(eventId),
  createEvent: (data) => mockDb.createEvent(data),
  updateEvent: (eventId, data) => mockDb.updateEvent(eventId, data),
  previewInvite: (inviteCode) => mockDb.previewInvite(inviteCode),
  joinEvent: (inviteCode) => mockDb.joinEvent(inviteCode),
  getActivityLog: (eventId) => mockDb.getActivityLog(eventId),
};
