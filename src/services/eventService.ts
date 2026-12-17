import { mockDb } from '../mocks/mockServerDb';
import type { ActivityItem, Event, EventInvitePreview } from '../types';
import { isRealBackendEnabled } from './aws/amplifyConfig';
import { apiRequest, getOptionalIdToken } from './aws/apiClient';
import type { EventService } from './contracts';

export const eventService: EventService = {
  getEvents: () =>
    isRealBackendEnabled() ? apiRequest<Event[]>('/events') : mockDb.getEvents(),

  getEvent: (eventId) =>
    isRealBackendEnabled()
      ? apiRequest<Event>(`/events/${encodeURIComponent(eventId)}`)
      : mockDb.getEvent(eventId),

  createEvent: (data) =>
    isRealBackendEnabled()
      ? apiRequest<Event>('/events', { method: 'POST', body: data })
      : mockDb.createEvent(data),

  updateEvent: (eventId, data) =>
    isRealBackendEnabled()
      ? apiRequest<Event>(`/events/${encodeURIComponent(eventId)}`, {
          method: 'PATCH',
          body: data,
        })
      : mockDb.updateEvent(eventId, data),

  async previewInvite(inviteCode) {
    if (!isRealBackendEnabled()) {
      return mockDb.previewInvite(inviteCode);
    }
    const clean = encodeURIComponent(inviteCode.trim().toUpperCase());
    const token = await getOptionalIdToken();
    if (token) {
      return apiRequest<EventInvitePreview>(`/invites/${clean}`, { auth: true });
    }
    return apiRequest<EventInvitePreview>(`/public/invites/${clean}`, { auth: false });
  },

  joinEvent: (inviteCode) =>
    isRealBackendEnabled()
      ? apiRequest<Event>('/events/join', {
          method: 'POST',
          body: { inviteCode: inviteCode.trim().toUpperCase() },
        })
      : mockDb.joinEvent(inviteCode),

  getActivityLog: (eventId) =>
    isRealBackendEnabled()
      ? apiRequest<ActivityItem[]>(`/events/${encodeURIComponent(eventId)}/activity`)
      : mockDb.getActivityLog(eventId),
};
