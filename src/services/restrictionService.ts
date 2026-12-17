import { mockDb } from '../mocks/mockServerDb';
import type { Restriction } from '../types';
import { isRealBackendEnabled } from './aws/amplifyConfig';
import { apiRequest } from './aws/apiClient';
import type { RestrictionService } from './contracts';

export const restrictionService: RestrictionService = {
  getMyRestrictions: (eventId) =>
    isRealBackendEnabled()
      ? apiRequest<Restriction[]>(`/events/${encodeURIComponent(eventId)}/restrictions/me`)
      : mockDb.getMyRestrictions(eventId),

  addRestriction: (eventId, blockedUserId) =>
    isRealBackendEnabled()
      ? apiRequest<Restriction>(`/events/${encodeURIComponent(eventId)}/restrictions`, {
          method: 'POST',
          body: { blockedUserId },
        })
      : mockDb.addRestriction(eventId, blockedUserId),

  removeRestriction: (eventId, restrictionId) =>
    isRealBackendEnabled()
      ? apiRequest<void>(
          `/events/${encodeURIComponent(eventId)}/restrictions/${encodeURIComponent(restrictionId)}`,
          { method: 'DELETE' }
        )
      : mockDb.removeRestriction(eventId, restrictionId),
};
