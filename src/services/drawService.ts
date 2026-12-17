import { mockDb } from '../mocks/mockServerDb';
import type { DrawService } from './contracts';

export const drawService: DrawService = {
  getDrawStatus: (eventId) => mockDb.getDrawStatus(eventId),
  startDraw: (eventId) => mockDb.startDraw(eventId),
  getMyAssignment: (eventId) => mockDb.getMyAssignment(eventId),
};
