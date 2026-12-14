import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { journeyApi } from '@/api/services/journey.service'
import type { SaveWeekNoteInput } from '@/types/journey'

export const journeyKeys = {
  today: ['journey', 'today'] as const,
  calendar: (month?: string) =>
    ['journey', 'calendar', month ?? 'current'] as const,
  recap: (month?: string) => ['journey', 'recap', month ?? 'current'] as const,
  milestones: ['journey', 'milestones'] as const,
  week: (date?: string) => ['journey', 'week', date ?? 'current'] as const,
}

export function useJourneyToday() {
  return useQuery({
    queryKey: journeyKeys.today,
    queryFn: () => journeyApi.getToday(),
  })
}

export function useJourneyCalendar(month?: string) {
  return useQuery({
    queryKey: journeyKeys.calendar(month),
    queryFn: () => journeyApi.getCalendar(month),
  })
}

export function useJourneyRecap(month?: string) {
  return useQuery({
    queryKey: journeyKeys.recap(month),
    queryFn: () => journeyApi.getRecap(month),
  })
}

export function useJourneyMilestones() {
  return useQuery({
    queryKey: journeyKeys.milestones,
    queryFn: () => journeyApi.listMilestones(),
  })
}

export function useJourneyWeek(date?: string) {
  return useQuery({
    queryKey: journeyKeys.week(date),
    queryFn: () => journeyApi.getWeek(date),
  })
}

export function useSaveWeekNote() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: SaveWeekNoteInput) => journeyApi.saveWeekNote(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['journey', 'week'] })
    },
  })
}
