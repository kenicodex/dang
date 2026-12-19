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

const pickNumber = (obj: Record<string, unknown>, keys: string[]) => {
  for (const key of keys) {
    const v = obj[key]
    if (typeof v === 'number' && Number.isFinite(v)) return v
    if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)))
      return Number(v)
  }
  return undefined
}

/**
 * Reads the streak from whichever shape the endpoint returns: a flat object
 * (`current`, `currentStreak`, `count`), or nested under `streak` / `data`.
 */
export function toStreak(value: unknown): Streak | undefined {
  const root = toObject<Record<string, unknown>>(value)
  if (!root) return undefined
  const nested =
    toObject<Record<string, unknown>>(root.streak) ??
    toObject<Record<string, unknown>>(root.data) ??
    root
  const current = pickNumber(nested, [
    'current',
    'currentStreak',
    'current_streak',
    'count',
    'days',
  ])
  if (current === undefined) return undefined
  const longest =
    pickNumber(nested, [
      'longest',
      'longestStreak',
      'longest_streak',
      'best',
    ]) ?? current
  const lastActiveAt =
    typeof nested.lastActiveAt === 'string' ? nested.lastActiveAt : undefined
  return { current, longest, lastActiveAt }
}

export function createStreaksService(
  client: ApiClientInterface = apiClient,
): StreaksService {
  return {
    getMyStreak: () => client.get('/streaks/me').then((v) => toStreak(v)),
    checkIn: (input) => client.post<CheckInResult>('/streaks/check-in', input),
  }
}

export const streaksApi: StreaksService = createStreaksService()
