import type {
  Badge,
  Challenge,
  DailyRewards,
  Leaderboard,
} from '@/types/rewards'

/**
 * Switch between dummy and live data for challenges and badges.
 * true: use the dummy data below. false: call the /rewards endpoints.
 */
export const useMockData = false

/** Challenges page: true shows the dummy challenge, today's tasks and badges. */
export const useMockChallenges = false

/** Leaderboard only: true shows the dummy standings, false calls /rewards/leaderboard. */
export const useMockLeaderboard = false

const inDays = (days: number) =>
  new Date(Date.now() + days * 86_400_000).toISOString()

export const MOCK_CHALLENGES: Challenge[] = [
  {
    id: 'mock-july-bloom',
    title: 'The Bloom Badge',
    subtitle: 'July challenge',
    emoji: '🌻',
    progress: 13,
    target: 20,
    joined: true,
    endsAt: inDays(13),
  },
]

/** Today's three tasks and the bonus for finishing them all. */
export const MOCK_DAILY: DailyRewards = {
  tasks: [
    {
      id: 'mock-prayer',
      title: "Check in & read today's prayer",
      description: '',
      icon: '🙏',
      points: 15,
      done: true,
      progress: 1,
      goal: 1,
    },
    {
      id: 'mock-replies',
      title: 'Reply to 3 posts',
      description: '',
      icon: '💬',
      points: 20,
      done: false,
      progress: 1,
      goal: 3,
    },
    {
      id: 'mock-live',
      title: 'Join a live room',
      description: '',
      icon: '🎙️',
      points: 30,
      done: false,
      progress: 0,
      goal: 1,
    },
  ],
  bonus: { points: 50 },
}

export const MOCK_BADGES: Badge[] = [
  {
    id: 'mock-mar',
    month: 'March',
    name: 'The Seed',
    emoji: '🌱',
    earned: true,
    earnedAt: '2026-03-31T00:00:00Z',
  },
  {
    id: 'mock-apr',
    month: 'April',
    name: 'The Rain',
    emoji: '💼',
    earned: true,
    earnedAt: '2026-04-30T00:00:00Z',
  },
  {
    id: 'mock-may',
    month: 'May',
    name: 'The Fire',
    emoji: '❤️',
    earned: true,
    earnedAt: '2026-05-31T00:00:00Z',
  },
  {
    id: 'mock-jun',
    month: 'June',
    name: 'The Sun',
    emoji: '👫',
    earned: true,
    earnedAt: '2026-06-30T00:00:00Z',
  },
  {
    id: 'mock-jul',
    month: 'July',
    name: 'The Bloom',
    emoji: '🌻',
    earned: false,
    progress: 13,
    threshold: 20,
  },
  { id: 'mock-aug', month: 'August', name: '', emoji: '🔒', earned: false },
]

/** Local photos for the mock standings, by entry id. */
export const MOCK_AVATAR_SOURCES: Record<string, number> = {
  'mock-vivian': require('@/assets/images/leaderboard/avatars/vivian.png'),
  'mock-aisha': require('@/assets/images/leaderboard/avatars/aisha.png'),
  'mock-freedaus': require('@/assets/images/leaderboard/avatars/freedaus.png'),
  'mock-you': require('@/assets/images/leaderboard/avatars/you.png'),
}

export const MOCK_LEADERBOARD_PAGE: Leaderboard = {
  entries: [
    {
      id: 'mock-vivian',
      displayName: 'Vivian Amhanosi',
      avatarUrl: '',
      points: 89,
    },
    { id: 'mock-aisha', displayName: 'Aisha Aminu', avatarUrl: '', points: 88 },
    {
      id: 'mock-freedaus',
      displayName: 'Freedaus Williams',
      avatarUrl: '',
      points: 87,
    },
    { id: 'mock-you', displayName: 'YOU', avatarUrl: '', points: 84 },
  ],
  me: {
    place: 20,
    points: 84,
    nextPlace: { place: 19, pointsToPass: 1 },
  },
  hasMore: false,
  nextOffset: null,
}
