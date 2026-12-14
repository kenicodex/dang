import { toArray } from '@/api/normalize'
import type { ApiClientInterface } from '@/api/client'
import { apiClient } from '@/api/client'
import type {
  Badge,
  Challenge,
  DailyRewards,
  EarningRules,
  Leaderboard,
  LeaderboardParams,
  PointsEntry,
  PointsHistoryParams,
  RewardsSummary,
} from '@/types/rewards'

export interface RewardsService {
  getMySummary: () => Promise<RewardsSummary>
  getEarningRules: () => Promise<EarningRules>
  getDailyRewards: () => Promise<DailyRewards>
  getPointsHistory: (params?: PointsHistoryParams) => Promise<PointsEntry[]>
  listChallenges: () => Promise<Challenge[]>
  getChallenge: (id: string) => Promise<Challenge>
  joinChallenge: (id: string) => Promise<void>
  listBadges: () => Promise<Badge[]>
  getLeaderboard: (params?: LeaderboardParams) => Promise<Leaderboard>
}

export function createRewardsService(
  client: ApiClientInterface = apiClient,
): RewardsService {
  return {
    getMySummary: () => client.get('/rewards/me'),
    getEarningRules: () => client.get('/rewards/earning'),
    getDailyRewards: () => client.get('/rewards/daily'),
    getPointsHistory: (params) =>
      client
        .get('/rewards/me/history', params as any)
        .then((v) => toArray<PointsEntry>(v)),
    listChallenges: () =>
      client.get('/rewards/challenges').then((v) => toArray<Challenge>(v)),
    getChallenge: (id) => client.get(`/rewards/challenges/${id}`),
    joinChallenge: (id) => client.post(`/rewards/challenges/${id}/join`),
    listBadges: () =>
      client.get('/rewards/badges').then((v) => toArray<Badge>(v)),
    getLeaderboard: (params) =>
      client.get('/rewards/leaderboard', params as any),
  }
}

export const rewardsApi: RewardsService = createRewardsService()
