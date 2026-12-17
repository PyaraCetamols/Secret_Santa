import { mockDb } from '../mocks/mockServerDb';
import type { AuthService } from './contracts';

export const authService: AuthService = {
  login: (email, password) => mockDb.login(email, password),
  signup: (data) => mockDb.signup(data),
  logout: () => mockDb.logout(),
  getCurrentUser: () => mockDb.getCurrentUser(),
  requestPasswordReset: (email) => mockDb.requestPasswordReset(email),
  listDemoUsers: () => mockDb.listDemoUsers(),
  switchDemoUser: (userId) => mockDb.switchDemoUser(userId),
};
