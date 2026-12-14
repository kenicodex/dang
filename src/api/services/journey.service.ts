import { toArray } from '@/api/normalize'
import type { ApiClientInterface } from '@/api/client'
import { apiClient } from '@/api/client'
import type {
  JourneyCalendar,
  JourneyMilestone,
  JourneyRecap,
  JourneyToday,
  JourneyWeek,
  SaveWeekNoteInput,
} from '@/types/journey'

export interface JourneyService {
  getToday: () => Promise<JourneyToday>
  getCalendar: (month?: string) => Promise<JourneyCalendar>
  getRecap: (month?: string) => Promise<JourneyRecap>
  listMilestones: () => Promise<JourneyMilestone[]>
  getWeek: (date?: string) => Promise<JourneyWeek>
  saveWeekNote: (input: SaveWeekNoteInput) => Promise<JourneyWeek>
}

export function createJourneyService(
  client: ApiClientInterface = apiClient,
): JourneyService {
  return {
    getToday: () => client.get('/journey/today'),
    getCalendar: (month) =>
      client.get('/journey/calendar', month ? { month } : undefined),
    getRecap: (month) =>
      client.get('/journey/recap', month ? { month } : undefined),
    listMilestones: () =>
      client
        .get('/journey/milestones')
        .then((v) => toArray<JourneyMilestone>(v)),
    getWeek: (date) => client.get('/journey/week', date ? { date } : undefined),
    saveWeekNote: (input) => client.put('/journey/week/note', input),
  }
}

export const journeyApi: JourneyService = createJourneyService()
