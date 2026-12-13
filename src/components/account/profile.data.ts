import type { AuthUser } from '@/types/auth'

export const PROFILE_INTERESTS = [
  'Career',
  'Business',
  'Money',
  'Food',
  'Fashion',
  'Relationships',
  'Parenting',
  'Faith',
  'Travel',
  'Technology',
  'Creativity',
  'Mental Health',
  'Leadership',
  'Fitness',
  'Learning',
  'Wellness',
]

export interface ProfileMediaItem {
  id: string
  url: string
  type: 'image' | 'video'
}

export interface LeaderboardEntry {
  id: string
  displayName: string
  avatarUrl: string
  points: number
}

/** Placeholder used only before the signed-in user has loaded. Blank on purpose: no sample member. */
export const NO_PROFILE = {
  id: '',
  displayName: '',
  handle: '',
  email: '',
  role: 'member',
  isVerified: false,
  has2FA: false,
  membershipTier: '',
  onboardingCompleted: false,
} as AuthUser
