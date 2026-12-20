import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import { rewardsApi } from '@/api/services/rewards.service'
import {
  MOCK_BADGES,
  MOCK_CHALLENGES,
  MOCK_DAILY,
  MOCK_LEADERBOARD_PAGE,
  useMockChallenges,
  useMockLeaderboard,
} from '@/api/mock/rewards.mock'
import type {
  DailyRewards,
  LeaderboardParams,
  LeaderboardPeriod,
  PointsHistoryParams,
} from '@/types/rewards'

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
  const live = useQuery({
    queryKey: rewardsKeys.daily,
    queryFn: () => rewardsApi.getDailyRewards(),
    enabled: !useMockChallenges,
  })
  return (useMockChallenges ? mockQuery(MOCK_DAILY) : live) as ReturnType<
    typeof useQuery<DailyRewards>
  >
}

export function usePointsHistory(params?: PointsHistoryParams) {
  return useQuery({
    queryKey: rewardsKeys.history(params),
    queryFn: () => rewardsApi.getPointsHistory(params),
  })
}

/** Stands in for a query result when mock data is on. */
function mockQuery<T>(data: T) {
  return {
    data,
    isPending: false,
    isLoading: false,
    isError: false,
    isSuccess: true,
    isRefetching: false,
    isFetching: false,
    refetch: async () => undefined,
  }
}

function useLiveChallenges() {
  return useQuery({
    queryKey: rewardsKeys.challenges,
    queryFn: () => rewardsApi.listChallenges(),
    enabled: !useMockChallenges,
  })
}

export function useChallenges() {
  const live = useLiveChallenges()
  return (useMockChallenges ? mockQuery(MOCK_CHALLENGES) : live) as ReturnType<
    typeof useLiveChallenges
  >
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

function useLiveBadges() {
  return useQuery({
    queryKey: rewardsKeys.badges,
    queryFn: () => rewardsApi.listBadges(),
    enabled: !useMockChallenges,
  })
}

export function useBadges() {
  const live = useLiveBadges()
  return (useMockChallenges ? mockQuery(MOCK_BADGES) : live) as ReturnType<
    typeof useLiveBadges
  >
}

function useLiveLeaderboard(params?: LeaderboardParams) {
  return useQuery({
    queryKey: rewardsKeys.leaderboard(params),
    queryFn: () => rewardsApi.getLeaderboard(params),
    enabled: !useMockLeaderboard,
  })
}

export function useLeaderboard(params?: LeaderboardParams) {
  const live = useLiveLeaderboard(params)
  return (
    useMockLeaderboard ? mockQuery(MOCK_LEADERBOARD_PAGE) : live
  ) as ReturnType<typeof useLiveLeaderboard>
}

/** Leaderboard pages for one period, loaded with "Load more" (offset = nextOffset). */
function useLiveLeaderboardPages(period: LeaderboardPeriod) {
  return useInfiniteQuery({
    queryKey: ['rewards', 'leaderboard-pages', period] as const,
    queryFn: ({ pageParam }) =>
      rewardsApi.getLeaderboard({ period, offset: pageParam, limit: 50 }),
    initialPageParam: 0,
    enabled: !useMockLeaderboard,
    getNextPageParam: (last) =>
      last.hasMore !== false && typeof last.nextOffset === 'number'
        ? last.nextOffset
        : undefined,
  })
}

export function useLeaderboardPages(period: LeaderboardPeriod) {
  const live = useLiveLeaderboardPages(period)
  if (!useMockLeaderboard) return live
  return {
    ...mockQuery({ pages: [MOCK_LEADERBOARD_PAGE], pageParams: [0] }),
    hasNextPage: false,
    isFetchingNextPage: false,
    fetchNextPage: async () => undefined,
  } as unknown as ReturnType<typeof useLiveLeaderboardPages>
}
