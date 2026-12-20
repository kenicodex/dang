import type { Badge, Challenge, DailyRewards } from '@/types/rewards'

/**
 * The spec publishes no response schemas for /rewards/*, so these readers accept
 * the likely field names and skip anything they cannot use. Replace them with
 * typed mappers once the backend documents the responses.
 */

export interface DailyTask {
  id: string
  title: string
  description: string
  /** Emoji shown in the task's icon tile. */
  icon: string
  points: number
  done: boolean
  /** Progress towards the goal, e.g. 1 of 3 replies. */
  progress: number
  goal: number
}

export interface FeaturedChallenge {
  id: string
  emoji: string
  title: string
  subtitle: string
  current: number
  target: number
  daysLeft: number | null
}

export interface ChallengeBadge {
  id: string
  month: string
  name: string
  emoji: string
  earned: boolean
  progressLabel: string | null
}

const asRecord = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === 'object' ? (value as Record<string, unknown>) : null

const str = (value: unknown, fallback = ''): string =>
  typeof value === 'string' ? value : fallback

const num = (value: unknown, fallback = 0): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback

export function toDailyTasks(daily: DailyRewards | undefined): DailyTask[] {
  const raw = Array.isArray(daily?.tasks) ? daily.tasks : []
  return raw.flatMap((item): DailyTask[] => {
    const task = asRecord(item)
    if (!task || typeof task.id !== 'string') return []
    return [
      {
        id: task.id,
        title: str(task.title ?? task.name, 'Daily task'),
        description: str(task.description ?? task.subtitle),
        icon: str(task.icon ?? task.emoji, '✨'),
        points: num(task.points ?? task.pointValue, 0),
        done: task.done === true || task.completed === true,
        progress: num(task.progress, 0),
        goal: Math.max(1, num(task.goal ?? task.target, 1)),
      },
    ]
  })
}

export function toFeaturedChallenge(
  challenges: Challenge[] | undefined,
): FeaturedChallenge | null {
  const first = (challenges ?? []).map(asRecord).find((c) => c && c.id)
  if (!first) return null
  const target = num(first.target ?? first.goal ?? first.total, 0)
  return {
    id: str(first.id),
    emoji: str(first.emoji, '🏆'),
    title: str(first.title ?? first.name, 'Challenge'),
    subtitle: str(first.subtitle ?? first.description),
    current: num(first.progress ?? first.current, 0),
    target,
    daysLeft: typeof first.daysLeft === 'number' ? first.daysLeft : null,
  }
}

export function toChallengeBadges(
  badges: Badge[] | undefined,
): ChallengeBadge[] {
  return (badges ?? []).flatMap((item): ChallengeBadge[] => {
    const badge = asRecord(item)
    if (!badge || typeof badge.id !== 'string') return []
    const earned = badge.earned === true
    const current = num(badge.progress ?? badge.current, -1)
    const target = num(badge.target ?? badge.goal, -1)
    return [
      {
        id: badge.id,
        month: str(badge.month ?? badge.name, 'Badge'),
        name: str(badge.theme ?? badge.subtitle, ''),
        emoji: str(badge.emoji ?? badge.icon, '🏅'),
        earned,
        progressLabel:
          !earned && current >= 0 && target > 0
            ? `${current} / ${target}`
            : null,
      },
    ]
  })
}
