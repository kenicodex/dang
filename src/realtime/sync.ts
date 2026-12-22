/**
 * Maps the server's realtime events onto React Query caches and the new-posts store.
 * Each handler only refreshes data; screens keep their own loading states.
 */
import { useEffect } from 'react'
import { useQueryClient, type QueryClient } from '@tanstack/react-query'
import type { Socket } from 'socket.io-client'

import { eventsKeys } from '@/api/hooks/events.hooks'
import { notificationKeys } from '@/api/hooks/notifications.hooks'
import { postsKeys } from '@/api/hooks/posts.hooks'
import { spacesKeys } from '@/api/hooks/spaces.hooks'
import { subscriptionsKeys } from '@/api/hooks/subscriptions.hooks'
import { usersKeys } from '@/api/hooks/users.hooks'
import { useAuthStore } from '@/store/useAuthStore'
import { useRealtimeStore } from '@/store/useRealtimeStore'
import { connectRealtime, disconnectRealtime } from './socket'

interface PaymentUpdated {
  paymentId: string
  status: string
}
interface AccountUpdated {
  reason?: string
}
interface SpaceIdPayload {
  spaceId: string
}
interface LiveRoomSpeaking {
  eventId: string
  canSpeak: boolean
}
interface LiveRoomState {
  eventId?: string
}

function bind(socket: Socket, queryClient: QueryClient) {
  const invalidate = (queryKey: readonly unknown[]) =>
    queryClient.invalidateQueries({ queryKey })

  socket.on('notifications.changed', () => {
    invalidate(notificationKeys.all)
  })

  socket.on('payment.updated', (_p: PaymentUpdated) => {
    invalidate(subscriptionsKeys.all)
  })

  socket.on('account.updated', (_p: AccountUpdated) => {
    invalidate(usersKeys.me)
    invalidate(subscriptionsKeys.all)
  })

  socket.on('space.pending.changed', (p: SpaceIdPayload) => {
    invalidate(spacesKeys.applications(p.spaceId))
    invalidate([...postsKeys.all, 'pending', p.spaceId])
  })

  socket.on('space.posts.new', (p: SpaceIdPayload) => {
    if (p?.spaceId) useRealtimeStore.getState().addNewPosts(p.spaceId)
  })

  socket.on('liveRoom.speaking', (p: LiveRoomSpeaking) => {
    // Speaker or listener changed for this user: reload the room's meeting and member lists.
    invalidate([...spacesKeys.all, 'meetings'])
    invalidate([...spacesKeys.all, 'members'])
    if (p?.eventId) invalidate(eventsKeys.detail(p.eventId))
  })

  socket.on('liveRoom.state', (p: LiveRoomState) => {
    invalidate([...spacesKeys.all, 'meetings'])
    if (p?.eventId) invalidate(eventsKeys.detail(p.eventId))
  })

  socket.on('liveRoom.speakers.changed', () => {
    invalidate([...spacesKeys.all, 'meetings'])
    invalidate([...spacesKeys.all, 'members'])
  })

  socket.on('liveRoom.hands.changed', () => {
    invalidate([...spacesKeys.all, 'hands'])
  })
}

/** Keeps one realtime connection open while the user is signed in. */
export function useRealtimeSync() {
  const queryClient = useQueryClient()
  const accessToken = useAuthStore((s) => s.accessToken)

  useEffect(() => {
    if (!accessToken) {
      disconnectRealtime()
      return
    }
    // The connection stays open for the signed-in session; screens manage their own follows.
    connectRealtime((socket) => bind(socket, queryClient))
  }, [accessToken, queryClient])
}
