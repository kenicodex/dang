import type { LiveSession } from '@/types/learning'

export type SessionStatus = 'live' | 'upcoming' | 'past'

export interface SessionEntry {
  id: string
  courseId: string
  title: string
  host: string
  hostAvatarUrl: string
  status: SessionStatus
  dateLabel: string
  startsAt?: Date
  duration?: string
  participantCount: number
}

export interface RoomParticipant {
  id: string
  name: string
  avatarUrl?: string
  initials: string
  isHost?: boolean
  micOn: boolean
  cameraOn: boolean
  tileColor: string
}

export interface ChatMessage {
  id: string
  name: string
  avatarUrl?: string
  text: string
  time: string
}

// No API endpoint yet for room attendees, chat, replay tiles or waiting-room previews.
export const ROOM_ATTENDEE_LIST: RoomParticipant[] = []
export const ROOM_CHAT: ChatMessage[] = []
export const REPLAY_TILES: RoomParticipant[] = []
export const WAITING_ROOM_PREVIEW: RoomParticipant[] = []

export function toSessionEntry(session: LiveSession): SessionEntry {
  const parsed = new Date(`${session.date} ${session.startTime}`)
  const startsAt = Number.isNaN(parsed.getTime()) ? undefined : parsed
  const status: SessionStatus = session.isLive
    ? 'live'
    : startsAt && startsAt.getTime() > Date.now()
      ? 'upcoming'
      : 'past'
  return {
    id: session.id,
    courseId: '',
    title: session.title,
    host: session.host,
    hostAvatarUrl: session.hostAvatarUrl ?? '',
    status,
    dateLabel: `${session.date} · ${session.startTime}`,
    startsAt,
    participantCount: session.participantCount,
  }
}
