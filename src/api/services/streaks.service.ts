import { toObject } from '@/api/normalize'
import type { ApiClientInterface } from '@/api/client'
import { apiClient } from '@/api/client'

/**
 * No response schema was published for this endpoint (`{}` in the docs) — this
 * shape is a best-effort guess based on common streak-tracking fields, not a
 * confirmed contract. Verify against a live response before relying on it.
 */
export interface Streak {
  current: number
  longest: number
  lastActiveAt?: string
}

/**
 * Mood values are partly confirmed: LOW and STRUGGLING return support lines
 * (per the docs). The other values are a guess from the example ("GREAT") and
 * need checking against the backend.
 */
export type CheckInMood = 'GREAT' | 'GOOD' | 'OKAY' | 'LOW' | 'STRUGGLING'

export interface CheckInInput {
  mood?: CheckInMood
  moodNote?: string
  /** Daily intention, private to the member. Send again later to change it. */
  intention?: string
}

export interface CheckInResult {
  /** Support lines returned for LOW or STRUGGLING moods. Shape not published. */
  support?: unknown
  [key: string]: unknown
}

export interface StreaksService {
  getMyStreak: () => Promise<Streak | undefined>
  checkIn: (input: CheckInInput) => Promise<CheckInResult>
}

export function createStreaksService(
  client: ApiClientInterface = apiClient,
): StreaksService {
  return {
    getMyStreak: () =>
      client.get('/streaks/me').then((v) => toObject<Streak>(v)),
    checkIn: (input) => client.post<CheckInResult>('/streaks/check-in', input),
  }
}

export const streaksApi: StreaksService = createStreaksService()
