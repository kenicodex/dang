// Member rewards (/rewards/*). The spec publishes no response schemas for most
// of these, so the response types are guesses from the endpoint descriptions.

export interface RewardsSummary {
  points: number
  rankThisMonth?: number
  streak?: number
  nextMilestone?: { label?: string; target?: number; [key: string]: unknown }
  badges?: unknown[]
  [key: string]: unknown
}

export interface EarningRules {
  rules: unknown[]
  streakMilestones?: unknown[]
  dailyBonus?: unknown
  [key: string]: unknown
}

export interface DailyRewards {
  tasks: Array<{ id: string; done?: boolean; [key: string]: unknown }>
  bonus?: unknown
  monthlyBadge?: unknown
  [key: string]: unknown
}

export interface PointsEntry {
  id?: string
  points?: number
  balanceAfter?: number
  reason?: string
  createdAt?: string
  [key: string]: unknown
}

export interface PointsHistoryParams {
  page?: number
  pageSize?: number
}

export interface ChallengeGoal {
  id?: string
  actionId?: string
  title?: string
  target?: number
  progress?: number
  [key: string]: unknown
}

/** GET /rewards/challenges items. Fields are read tolerantly: no response schema is published. */
export interface Challenge {
  id: string
  title?: string
  subtitle?: string | null
  category?: string | null
  progress?: number
  target?: number
  joined?: boolean
  startsAt?: string
  endsAt?: string
  goals?: ChallengeGoal[]
  rewardPoints?: number
  /** Emoji shown on the featured card. */
  emoji?: string
  [key: string]: unknown
}

export interface Badge {
  id: string
  /** Month name for badges not yet earned, e.g. "July". */
  month?: string
  name?: string
  description?: string | null
  emoji?: string | null
  earned?: boolean
  earnedAt?: string | null
  progress?: number
  threshold?: number | null
  [key: string]: unknown
}

export type LeaderboardPeriod = 'week' | 'month' | 'all'

export interface LeaderboardParams {
  period?: LeaderboardPeriod
  offset?: number
  limit?: number
}

export interface LeaderboardMe {
  place?: number
  points?: number
  /** The place above her, and the points needed to pass it ("185 to 4th place"). */
  nextPlace?: { place?: number; points?: number; pointsToPass?: number } | null
  [key: string]: unknown
}

/** One page of GET /rewards/leaderboard (up to 50 places). */
export interface Leaderboard {
  entries: unknown[]
  me?: LeaderboardMe | null
  nextOffset?: number | null
  hasMore?: boolean
  [key: string]: unknown
}
