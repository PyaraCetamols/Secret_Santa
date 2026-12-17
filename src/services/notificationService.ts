import { mockDb } from '../mocks/mockServerDb';
import type { NotificationService } from './contracts';

export const notificationService: NotificationService = {
  getNotifications: () => mockDb.getNotifications(),
  markAsRead: (notificationId) => mockDb.markAsRead(notificationId),
  markAllAsRead: () => mockDb.markAllAsRead(),
};
