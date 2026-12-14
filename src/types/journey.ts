// Member journey (/journey/*). The spec publishes no response schemas, so the
// response types are guesses from the endpoint descriptions. Verify them.

export type JourneyMood = 'GREAT' | 'GOOD' | 'OKAY' | 'LOW' | 'STRUGGLING'

export interface JourneyToday {
  mood?: JourneyMood | null
  moodNote?: string | null
  intention?: string | null
  streak?: { current?: number; endedStreak?: string; [key: string]: unknown }
  [key: string]: unknown
}

export interface CalendarDay {
  date: string
  mood?: JourneyMood | null
  active?: boolean
  [key: string]: unknown
}

export interface JourneyCalendar {
  month: string
  days: CalendarDay[]
  [key: string]: unknown
}

export interface JourneyRecap {
  month: string
  activeDays?: number
  moods?: Partial<Record<JourneyMood, number>>
  posts?: number
  points?: number
  lessons?: number
  events?: number
  badges?: number
  [key: string]: unknown
}

export interface JourneyMilestone {
  id?: string
  kind?: 'BADGE' | 'STREAK' | 'CHALLENGE' | 'COURSE' | string
  title?: string
  achievedAt?: string
  [key: string]: unknown
}

export interface JourneyWeek {
  start: string
  end: string
  recap?: Record<string, unknown>
  note?: string | null
  [key: string]: unknown
}

export interface SaveWeekNoteInput {
  /** Any day in the week. Defaults to this week. */
  date?: string
  /** Empty clears the note. */
  note: string
}
