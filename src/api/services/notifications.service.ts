import { toCursorPage } from '@/api/normalize'
import type { ApiClientInterface } from '@/api/client'
import { apiClient } from '@/api/client'
import type { CursorPaginated } from '@/api/services/posts.service'
import type {
  DirectMessage,
  MessageAttachmentLink,
  NotificationItem,
  NotificationPreferences,
  NotificationQuery,
  UnreadCount,
  UpdateNotificationPreferencesInput,
} from '@/types/notifications'

export interface NotificationsService {
  listNotifications: (
    query?: NotificationQuery,
  ) => Promise<CursorPaginated<NotificationItem>>
  getPreferences: () => Promise<NotificationPreferences>
  updatePreferences: (
    input: UpdateNotificationPreferencesInput,
  ) => Promise<NotificationPreferences>
  getUnreadCount: () => Promise<UnreadCount>
  markAllRead: () => Promise<void>
  markRead: (id: string) => Promise<void>
  getDirectMessage: (id: string) => Promise<DirectMessage>
  getMessageAttachmentLink: (id: string) => Promise<MessageAttachmentLink>
}

export function createNotificationsService(
  client: ApiClientInterface = apiClient,
): NotificationsService {
  return {
    listNotifications: (query) =>
      client
        .get('/notifications', query as any)
        .then((v) => toCursorPage<NotificationItem>(v)),
    getPreferences: () => client.get('/notifications/preferences'),
    updatePreferences: (input) =>
      client.put('/notifications/preferences', input),
    getUnreadCount: () => client.get('/notifications/unread-count'),
    markAllRead: () => client.post('/notifications/read-all'),
    markRead: (id) => client.patch(`/notifications/${id}/read`),
    getDirectMessage: (id) => client.get(`/notifications/messages/${id}`),
    getMessageAttachmentLink: (id) =>
      client.get(`/notifications/messages/${id}/attachment`),
  }
}

export const notificationsApi: NotificationsService =
  createNotificationsService()
