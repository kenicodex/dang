import type { FeaturedChallenge, ChallengeBadge } from './challenges.data'
import type { Badge, Challenge, LeaderboardMe } from '@/types/rewards'

// The member rewards endpoints publish no response schemas, so these read the
// fields the endpoint descriptions name and fall back to safe defaults.

function sum(values: (number | undefined)[]) {
  return values.reduce<number>((total, v) => total + (v ?? 0), 0)
}

/** Shows a challenge on the featured card: progress across its goals, days left. */
export function toFeatured(challenge: Challenge): FeaturedChallenge {
  const goals = challenge.goals ?? []
  const current = goals.length
    ? sum(goals.map((g) => g.progress))
    : (challenge.progress ?? 0)
  const target = goals.length
    ? sum(goals.map((g) => g.target))
    : (challenge.target ?? 0)
  const daysLeft = challenge.endsAt
    ? Math.max(
        0,
        Math.ceil((Date.parse(challenge.endsAt) - Date.now()) / 86_400_000),
      )
    : null
  return {
    id: challenge.id,
    emoji: typeof challenge.emoji === 'string' ? challenge.emoji : '🏆',
    title: challenge.title ?? 'Challenge',
    subtitle: challenge.subtitle ?? challenge.category ?? 'Challenge',
    current,
    target,
    daysLeft: Number.isNaN(daysLeft) ? null : daysLeft,
  }
}

export function toChallengeBadge(badge: Badge): ChallengeBadge {
  const earned = !!badge.earned
  const earnedDate = badge.earnedAt ? new Date(badge.earnedAt) : null
  const earnedMonth =
    earnedDate && !Number.isNaN(earnedDate.getTime())
      ? earnedDate.toLocaleDateString('en-US', { month: 'long' })
      : ''
  const month = earnedMonth || badge.month || ''
  const progressLabel =
    !earned &&
    typeof badge.progress === 'number' &&
    typeof badge.threshold === 'number'
      ? `${badge.progress} / ${badge.threshold}`
      : null
  return {
    id: badge.id,
    month,
    name: badge.name ?? '',
    emoji: badge.emoji ?? '🏅',
    earned,
    progressLabel,
  }
}

function ordinal(n: number) {
  const mod100 = n % 100
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`
  switch (n % 10) {
    case 1:
      return `${n}st`
    case 2:
      return `${n}nd`
    case 3:
      return `${n}rd`
    default:
      return `${n}th`
  }
}

/** "185 to 4th place", from me.nextPlace, or null when the API doesn't send it. */
export function nextPlaceLabel(me: LeaderboardMe | null | undefined) {
  const next = me?.nextPlace
  if (!next || typeof next.place !== 'number') return null
  const points = next.pointsToPass ?? next.points
  if (typeof points !== 'number') return null
  return `${points} to ${ordinal(next.place)} place`
}
