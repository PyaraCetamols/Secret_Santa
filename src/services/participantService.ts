import { mockDb } from '../mocks/mockServerDb';
import type { Participant, WithdrawalResult } from '../types';
import { isRealBackendEnabled } from './aws/amplifyConfig';
import { apiRequest } from './aws/apiClient';
import type { ParticipantService } from './contracts';

export const participantService: ParticipantService = {
  getParticipants: (eventId) =>
    isRealBackendEnabled()
      ? apiRequest<Participant[]>(`/events/${encodeURIComponent(eventId)}/participants`)
      : mockDb.getParticipants(eventId),

  inviteDemoParticipant: (eventId, name, city) => {
    if (isRealBackendEnabled()) {
      return Promise.reject(
        new Error('Share the invitation link so guests can join with their own Cognito account.')
      );
    }
    return mockDb.inviteDemoParticipant(eventId, name, city);
  },

  removeParticipant: (eventId, participantId) =>
    isRealBackendEnabled()
      ? apiRequest<void>(
          `/events/${encodeURIComponent(eventId)}/participants/${encodeURIComponent(participantId)}`,
          { method: 'DELETE' }
        )
      : mockDb.removeParticipant(eventId, participantId),

  withdrawFromEvent: (eventId) =>
    isRealBackendEnabled()
      ? apiRequest<WithdrawalResult>(`/events/${encodeURIComponent(eventId)}/withdraw`, {
          method: 'POST',
        })
      : mockDb.withdrawFromEvent(eventId),
};
