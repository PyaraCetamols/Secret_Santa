import { mockDb } from '../mocks/mockServerDb';
import type { DrawResult, DrawStatus, MyAssignment } from '../types';
import { isRealBackendEnabled } from './aws/amplifyConfig';
import { apiRequest } from './aws/apiClient';
import type { DrawService } from './contracts';

export const drawService: DrawService = {
  getDrawStatus: (eventId) =>
    isRealBackendEnabled()
      ? apiRequest<DrawStatus>(`/events/${encodeURIComponent(eventId)}/draw/status`)
      : mockDb.getDrawStatus(eventId),

  startDraw: (eventId) =>
    isRealBackendEnabled()
      ? apiRequest<DrawResult>(`/events/${encodeURIComponent(eventId)}/draw`, { method: 'POST' })
      : mockDb.startDraw(eventId),

  getMyAssignment: (eventId) =>
    isRealBackendEnabled()
      ? apiRequest<MyAssignment | null>(`/events/${encodeURIComponent(eventId)}/assignment/me`)
      : mockDb.getMyAssignment(eventId),
};
