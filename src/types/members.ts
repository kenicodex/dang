import type { Auditable, Paginated } from './common'

export interface MemberProfile extends Auditable {
  displayName: string
  handle: string
  avatarUrl?: string
  bio?: string
  occupation?: string
  location?: string
  coverImageUrl?: string
  interests: string[]
  joinedAt: Date
  isOnline: boolean
  lastActiveAt?: Date
  isVerified: boolean
  membershipTier: string
  faithStreak?: number
  circlesCount: number
  isFollowing?: boolean
  mutualFriendCount?: number
  mutualFriendAvatars?: string[]
  followerCount?: number
  followingCount?: number
  joinedSpaceIds?: string[]
  websiteUrl?: string | null
  links?: string[]
  badges?: { innerCircle: boolean; foundingMember: boolean }
  businessCount?: number
  city?: string | null
  country?: string | null
  groupsInCommonCount?: number
  industry?: string | null
  jobTitle?: string | null
  isFollowedByMe?: boolean
  isFollowingMe?: boolean
  isMutedByMe?: boolean
  limited?: boolean
  mutualFollowCount?: number
  postCount?: number
  profileVisibility?: 'ALL_MEMBERS' | 'FOLLOWERS' | string
}

export type NearbyBasis = 'distance' | 'city' | 'none'

/** A member returned by GET /users/nearby. distanceKm is set when basis is 'distance'. */
export interface NearbyMember extends MemberProfile {
  distanceKm?: number | null
  userId?: string
  user?: { id: string; membershipTier?: string }
  industry?: string | null
  faithTradition?: string | null
  businessStage?: string | null
  timezone?: string | null
}

export interface NearbyResult {
  items: NearbyMember[]
  total: number
  basis: NearbyBasis
}

export interface MemberMatch {
  memberId: string
  profile: MemberProfile
  matchScore: number
  reasons: string[]
}

export interface DMThread extends Auditable {
  id: string
  participantIds: string[]
  participants: Array<Pick<MemberProfile, 'id' | 'displayName' | 'avatarUrl'>>
  lastMessageAt: Date
  lastMessagePreview?: string
  unreadCount: number
  isRead: boolean
}

export interface DMMessage extends Auditable {
  threadId: string
  fromMemberId: string
  content: string
  attachments?: Array<{ type: string; url: string }>
  readAt?: Date
  deliveredAt?: Date
  reactions?: Record<string, string[]>
}
