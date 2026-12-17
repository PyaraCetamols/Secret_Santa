import { mockDb } from '../mocks/mockServerDb';
import type { RestrictionService } from './contracts';

export const restrictionService: RestrictionService = {
  getMyRestrictions: (eventId) => mockDb.getMyRestrictions(eventId),
  addRestriction: (eventId, blockedUserId) => mockDb.addRestriction(eventId, blockedUserId),
  removeRestriction: (eventId, restrictionId) => mockDb.removeRestriction(eventId, restrictionId),
};
