import { mockDb } from '../mocks/mockServerDb';
import type { ParticipantService } from './contracts';

export const participantService: ParticipantService = {
  getParticipants: (eventId) => mockDb.getParticipants(eventId),
  inviteDemoParticipant: (eventId, name, city) => mockDb.inviteDemoParticipant(eventId, name, city),
  removeParticipant: (eventId, participantId) => mockDb.removeParticipant(eventId, participantId),
  withdrawFromEvent: (eventId) => mockDb.withdrawFromEvent(eventId),
};
