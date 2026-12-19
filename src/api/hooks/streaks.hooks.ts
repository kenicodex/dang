import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { journeyApi } from '@/api/services/journey.service'
import {
  streaksApi,
  toStreak,
  type CheckInInput,
  type Streak,
} from '@/api/services/streaks.service'

export const streaksKeys = {
  mine: ['streaks', 'me'] as const,
}

/**
 * The streak from GET /streaks/me. If that body has no readable count, falls
 * back to the `streak` in GET /journey/today, which the spec documents as
 * "my streak".
 */
export function useMyStreak(enabled = true) {
  return useQuery({
    queryKey: streaksKeys.mine,
    queryFn: async (): Promise<Streak | undefined> => {
      const direct = await streaksApi.getMyStreak()
      if (direct) return direct
      const today = await journeyApi.getToday()
      return toStreak(
        (today as { streak?: unknown } | undefined)?.streak ?? undefined,
      )
    },
    enabled,
  })
}

export function useCheckInMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CheckInInput) => streaksApi.checkIn(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: streaksKeys.mine })
    },
  })
}
