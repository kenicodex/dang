import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { rewardsApi } from '@/api/services/rewards.service'
import type { LeaderboardParams, PointsHistoryParams } from '@/types/rewards'

export const rewardsKeys = {
  summary: ['rewards', 'me'] as const,
  earning: ['rewards', 'earning'] as const,
  daily: ['rewards', 'daily'] as const,
  history: (params?: PointsHistoryParams) =>
    ['rewards', 'history', params ?? {}] as const,
  challenges: ['rewards', 'challenges'] as const,
  challenge: (id: string) => ['rewards', 'challenges', id] as const,
  badges: ['rewards', 'badges'] as const,
  leaderboard: (params?: LeaderboardParams) =>
    ['rewards', 'leaderboard', params ?? {}] as const,
}

export function useRewardsSummary() {
  return useQuery({
    queryKey: rewardsKeys.summary,
    queryFn: () => rewardsApi.getMySummary(),
  })
}

export function useEarningRules() {
  return useQuery({
    queryKey: rewardsKeys.earning,
    queryFn: () => rewardsApi.getEarningRules(),
  })
}

export function useDailyRewards() {
  return useQuery({
    queryKey: rewardsKeys.daily,
    queryFn: () => rewardsApi.getDailyRewards(),
  })
}

export function usePointsHistory(params?: PointsHistoryParams) {
  return useQuery({
    queryKey: rewardsKeys.history(params),
    queryFn: () => rewardsApi.getPointsHistory(params),
  })
}

export function useChallenges() {
  return useQuery({
    queryKey: rewardsKeys.challenges,
    queryFn: () => rewardsApi.listChallenges(),
  })
}

export function useChallenge(id: string) {
  return useQuery({
    queryKey: rewardsKeys.challenge(id),
    queryFn: () => rewardsApi.getChallenge(id),
    enabled: id.length > 0,
  })
}

export function useJoinChallenge() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => rewardsApi.joinChallenge(id),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: rewardsKeys.challenges })
      queryClient.invalidateQueries({ queryKey: rewardsKeys.challenge(id) })
    },
  })
}

export function useBadges() {
  return useQuery({
    queryKey: rewardsKeys.badges,
    queryFn: () => rewardsApi.listBadges(),
  })
}

export function useLeaderboard(params?: LeaderboardParams) {
  return useQuery({
    queryKey: rewardsKeys.leaderboard(params),
    queryFn: () => rewardsApi.getLeaderboard(params),
  })
}
