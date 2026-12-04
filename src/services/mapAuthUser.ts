import type { ApiUserRole, AuthApiUser, AuthUser, UserRole } from '@/types/auth'

const ROLE_MAP: Record<ApiUserRole, UserRole> = {
  MEMBER: 'member',
  MODERATOR: 'moderator',
  ADMIN: 'admin',
  FOUNDER: 'founder',
}

/** Returns an invalid-safe Date; `undefined` when the API value is missing or unparseable. */
function parseDate(value: string | undefined): Date | undefined {
  if (!value) return undefined
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? undefined : date
}

export function mapAuthApiUser(apiUser: AuthApiUser): AuthUser {
  const { profile } = apiUser
  const location = [profile.city, profile.country].filter(Boolean).join(', ') || undefined

  return {
    id: apiUser.id,
    displayName: profile.displayName,
    handle: profile.handle ?? apiUser.email.split('@')[0],
    email: apiUser.email,
    avatarUrl: profile.avatarUrl,
    coverImageUrl: profile.coverImageUrl,
    bio: profile.bio,
    location,
    website: profile.websiteUrl,
    interests: profile.interests,
    role: ROLE_MAP[apiUser.role] ?? 'member',
    isVerified: apiUser.isEmailVerified,
    has2FA: apiUser.twoFactorEnabled,
    createdAt: parseDate(apiUser.createdAt),
    membershipTier: apiUser.membershipTier,
    industry: profile.industry,
    businessStage: profile.businessStage,
    timezone: profile.timezone,
    faithTradition: profile.faithTradition,
    onboardingStep: profile.onboardingStep,
    onboardingCompleted: !!profile.onboardingCompletedAt,
  }
}
