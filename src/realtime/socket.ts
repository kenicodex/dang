/**
 * One Socket.IO connection for the whole app. It uses the same access token as API calls,
 * and reads it again on every (re)connect, so a refreshed token is used after a reconnect.
 */
import { io, type Socket } from 'socket.io-client'

import { authStorage } from '@/services/authStorage'
import { useAuthStore } from '@/store/useAuthStore'

const BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ?? 'https://dang-g9kj.onrender.com/'

let socket: Socket | null = null

// Reference counts, so a space or live room stays followed while any screen still shows it.
const spaceRefs = new Map<string, number>()
const liveRoomRefs = new Map<string, number>()

async function currentToken(): Promise<string> {
  const token =
    useAuthStore.getState().accessToken ?? (await authStorage.getAccessToken())
  return token ?? ''
}

function followAll(s: Socket) {
  for (const spaceId of spaceRefs.keys()) s.emit('space.follow', { spaceId })
  for (const eventId of liveRoomRefs.keys())
    s.emit('liveRoom.follow', { eventId })
}

/**
 * Opens the app's single connection. `setup` runs once, when the socket is created, so its
 * listeners are never attached twice. Later calls return the open socket.
 */
export function connectRealtime(setup: (s: Socket) => void): Socket {
  if (socket) return socket
  const s = io(BASE_URL, {
    auth: (cb) => {
      currentToken().then((token) => cb({ token }))
    },
    transports: ['websocket'],
    reconnection: true,
  })
  s.on('connect', () => followAll(s))
  setup(s)
  socket = s
  return s
}

export function disconnectRealtime() {
  socket?.disconnect()
  socket = null
  spaceRefs.clear()
  liveRoomRefs.clear()
}

function retain(
  refs: Map<string, number>,
  key: string,
  event: 'follow' | 'unfollow',
  kind: 'space' | 'liveRoom',
  field: 'spaceId' | 'eventId',
) {
  const count = refs.get(key) ?? 0
  refs.set(key, count + 1)
  if (count === 0 && socket?.connected) {
    socket.emit(`${kind}.${event}`, { [field]: key })
  }
}

function release(
  refs: Map<string, number>,
  key: string,
  kind: 'space' | 'liveRoom',
  field: 'spaceId' | 'eventId',
) {
  const count = refs.get(key) ?? 0
  if (count <= 1) {
    refs.delete(key)
    if (count === 1 && socket?.connected) {
      socket.emit(`${kind}.unfollow`, { [field]: key })
    }
  } else {
    refs.set(key, count - 1)
  }
}

/** Tells the server this app is viewing a space. Returns the stop function for the screen to call on close. */
export function followSpace(spaceId: string): () => void {
  retain(spaceRefs, spaceId, 'follow', 'space', 'spaceId')
  return () => release(spaceRefs, spaceId, 'space', 'spaceId')
}

/** Tells the server this app is viewing a live room. Returns the stop function for the screen to call on close. */
export function followLiveRoom(eventId: string): () => void {
  retain(liveRoomRefs, eventId, 'follow', 'liveRoom', 'eventId')
  return () => release(liveRoomRefs, eventId, 'liveRoom', 'eventId')
}
