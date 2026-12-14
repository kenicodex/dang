import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { streaksApi, type CheckInInput } from '@/api/services/streaks.service'

export const streaksKeys = {
  mine: ['streaks', 'me'] as const,
}

export function useMyStreak(enabled = true) {
  return useQuery({
    queryKey: streaksKeys.mine,
    queryFn: () => streaksApi.getMyStreak(),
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
