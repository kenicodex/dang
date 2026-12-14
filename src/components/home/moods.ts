export type MoodKey = 'great' | 'good' | 'okay' | 'low' | 'grateful'

export interface Mood {
  key: MoodKey
  emoji: string
  label: string
  message: string
}

export const MOODS: Mood[] = [
  {
    key: 'great',
    emoji: '😊',
    label: 'great',
    message: 'Great is good. keep going!',
  },
  {
    key: 'good',
    emoji: '🙂',
    label: 'good',
    message: 'Good is more than enough today.',
  },
  {
    key: 'okay',
    emoji: '😐',
    label: 'okay',
    message: 'Okay counts. Keep showing up.',
  },
  {
    key: 'low',
    emoji: '😔',
    label: 'low',
    message: "Low days pass. You're not alone in this.",
  },
  {
    key: 'grateful',
    emoji: '🤗',
    label: 'grateful',
    message: 'Gratitude looks good on you.',
  },
]

/**
 * The API's check-in moods. "grateful" has no API equivalent, so it is sent as GOOD.
 * STRUGGLING has no app option; the app's "low" maps to LOW.
 */
export const API_MOOD: Record<MoodKey, 'GREAT' | 'GOOD' | 'OKAY' | 'LOW'> = {
  great: 'GREAT',
  good: 'GOOD',
  okay: 'OKAY',
  low: 'LOW',
  grateful: 'GOOD',
}

/** Reads a saved API mood back to the app's option (STRUGGLING shows as low). */
export function moodKeyFromApi(
  mood: string | null | undefined,
): MoodKey | null {
  switch (mood) {
    case 'GREAT':
      return 'great'
    case 'GOOD':
      return 'good'
    case 'OKAY':
      return 'okay'
    case 'LOW':
    case 'STRUGGLING':
      return 'low'
    default:
      return null
  }
}
