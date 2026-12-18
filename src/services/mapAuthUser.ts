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
  // A payload can arrive without its profile block; treat that as an empty profile.
  const profile = (apiUser.profile ?? {}) as AuthApiUser['profile']
  const location =
    [profile.city, profile.country].filter(Boolean).join(', ') || undefined

  return {
    id: apiUser.id,
    // Apple sign-ins can arrive without an email (private relay or repeat login) or a name.
    displayName: profile.displayName ?? '',
    handle: profile.handle ?? apiUser.email?.split('@')[0] ?? apiUser.id,
    email: apiUser.email ?? '',
    phone: apiUser.phone ?? undefined,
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
    firstName: profile.firstName,
    lastName: profile.lastName,
    jobTitle: profile.jobTitle,
    links: profile.links,
    runsBusiness: profile.runsBusiness,
    industry: profile.industry,
    businessStage: profile.businessStage,
    timezone: profile.timezone,
    faithTradition: profile.faithTradition,
    onboardingStep: profile.onboardingStep,
    onboardingCompleted: !!profile.onboardingCompletedAt,
  }
}
