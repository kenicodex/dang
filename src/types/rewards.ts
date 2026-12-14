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

export interface Challenge {
  id: string
  title?: string
  progress?: number
  joined?: boolean
  [key: string]: unknown
}

export interface Badge {
  id: string
  name?: string
  earned?: boolean
  [key: string]: unknown
}

export type LeaderboardPeriod = 'week' | 'month' | 'all'

export interface LeaderboardParams {
  period?: LeaderboardPeriod
  offset?: number
  limit?: number
}

export interface Leaderboard {
  entries: unknown[]
  me?: unknown
  [key: string]: unknown
}
