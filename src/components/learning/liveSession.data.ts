import type { Lesson, LiveSession } from '@/types/learning'
import type { LiveStatus } from '@/api/services/learning.service'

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

/**
 * Builds a session from a lesson and its live state (WAITING, LIVE, ENDED).
 * Host, time and attendee count are not in those endpoints yet, so they are blank.
 */
export function lessonToSessionEntry(
  lesson: Lesson,
  state: LiveStatus['state'] | undefined,
): SessionEntry {
  const status: SessionStatus =
    state === 'LIVE' ? 'live' : state === 'WAITING' ? 'upcoming' : 'past'
  return {
    id: lesson.id,
    courseId: lesson.courseId,
    title: lesson.title,
    host: '',
    hostAvatarUrl: '',
    status,
    dateLabel: '',
    startsAt: undefined,
    duration: lesson.duration,
    participantCount: 0,
  }
}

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
