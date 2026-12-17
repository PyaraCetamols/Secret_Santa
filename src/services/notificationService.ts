import { mockDb } from '../mocks/mockServerDb';
import type { Notification } from '../types';
import { isRealBackendEnabled } from './aws/amplifyConfig';
import { apiRequest } from './aws/apiClient';
import type { NotificationService } from './contracts';

export const notificationService: NotificationService = {
  getNotifications: () =>
    isRealBackendEnabled()
      ? apiRequest<Notification[]>('/notifications')
      : mockDb.getNotifications(),

  markAsRead: (notificationId) =>
    isRealBackendEnabled()
      ? apiRequest<void>(`/notifications/${encodeURIComponent(notificationId)}/read`, {
          method: 'PATCH',
        })
      : mockDb.markAsRead(notificationId),

  markAllAsRead: () =>
    isRealBackendEnabled()
      ? apiRequest<void>('/notifications/read-all', { method: 'POST' })
      : mockDb.markAllAsRead(),
};
