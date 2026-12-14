import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import { notificationsApi } from '@/api/services/notifications.service'
import type {
  NotificationQuery,
  UpdateNotificationPreferencesInput,
} from '@/types/notifications'

export const notificationKeys = {
  all: ['notifications'] as const,
  list: (query?: NotificationQuery) =>
    ['notifications', 'list', query ?? {}] as const,
  unread: ['notifications', 'unread-count'] as const,
  preferences: ['notifications', 'preferences'] as const,
  message: (id: string) => ['notifications', 'message', id] as const,
}

export function useNotifications(query?: Omit<NotificationQuery, 'cursor'>) {
  return useInfiniteQuery({
    queryKey: notificationKeys.list(query),
    queryFn: ({ pageParam }) =>
      notificationsApi.listNotifications({ ...query, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  })
}

export function useUnreadCount() {
  return useQuery({
    queryKey: notificationKeys.unread,
    queryFn: () => notificationsApi.getUnreadCount(),
  })
}

export function useNotificationPreferences() {
  return useQuery({
    queryKey: notificationKeys.preferences,
    queryFn: () => notificationsApi.getPreferences(),
  })
}

export function useUpdateNotificationPreferences() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: UpdateNotificationPreferencesInput) =>
      notificationsApi.updatePreferences(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.preferences })
    },
  })
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => notificationsApi.markRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.all })
    },
  })
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.all })
    },
  })
}

export function useDirectMessage(id: string) {
  return useQuery({
    queryKey: notificationKeys.message(id),
    queryFn: () => notificationsApi.getDirectMessage(id),
    enabled: id.length > 0,
  })
}
