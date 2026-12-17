import { mockDb } from '../mocks/mockServerDb';

export * from './contracts';
export * from './authService';
export * from './eventService';
export * from './participantService';
export * from './restrictionService';
export * from './wishlistService';
export * from './drawService';
export * from './notificationService';
export { isRealBackendEnabled } from './aws/amplifyConfig';

export function resetDemoEnvironment(): void {
  mockDb.reset(false);
}
