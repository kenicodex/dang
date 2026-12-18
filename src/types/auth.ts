import type { SubscriptionTier } from './subscriptions'

export type UserRole = 'member' | 'moderator' | 'admin' | 'founder'

export interface AuthUser {
  id: string
  displayName: string
  /** Verified phone number, in international format, if any. */
  phone?: string
  handle: string
  email: string
  avatarUrl?: string
  coverImageUrl?: string
  bio?: string
  location?: string
  website?: string
  interests?: string[]
  followerCount?: number
  followingCount?: number
  role: UserRole
  isVerified: boolean
  has2FA: boolean
  subscriptionTierId?: string
  createdAt?: Date
  membershipTier: string
  firstName?: string
  lastName?: string
  jobTitle?: string
  links?: string[]
  runsBusiness?: boolean
  industry?: string
  businessStage?: string
  timezone?: string
  faithTradition?: string
  onboardingStep?: string
  /** False until the member has finished onboarding; drives where a signed-in user lands. */
  onboardingCompleted: boolean
}

export interface AuthContext {
  memberId: string
  role: UserRole
  subscriptionTier: SubscriptionTier | null
  isAnonymousMode?: boolean
  impersonatedBy?: string
}

export interface AuthSession {
  accessToken: string
  refreshToken: string
  expiresAt: Date
  user: AuthUser
}

export interface LoginCredentials {
  email: string
  password: string
  tfaCode?: string
}

export interface RegisterInput {
  email: string
  password: string
  displayName: string
  referralCode?: string
  timezone?: string
}

// --- Live API contract (matches the backend's /auth/* endpoints) ---

export type ApiUserRole = 'MEMBER' | 'MODERATOR' | 'ADMIN' | 'FOUNDER'

export interface AuthApiProfile {
  displayName: string
  handle?: string
  avatarUrl?: string
  coverImageUrl?: string
  websiteUrl?: string
  bio?: string
  city?: string
  country?: string
  firstName?: string
  lastName?: string
  jobTitle?: string
  links?: string[]
  runsBusiness?: boolean
  industry?: string
  businessStage?: string
  interests?: string[]
  timezone?: string
  faithTradition?: string
  onboardingStep?: string
  onboardingCompletedAt?: string
}

export interface AuthApiUser {
  id: string
  email: string
  /** The member's verified phone number, in international format, if any. */
  phone?: string | null
  role: ApiUserRole
  membershipTier: string
  isEmailVerified: boolean
  twoFactorEnabled: boolean
  createdAt: string
  profile: AuthApiProfile
}

export interface AuthTokenResponse {
  accessToken: string
  refreshToken: string
  user: AuthApiUser
}

export interface RegisterRequest {
  email: string
  password: string
  /** Full name as entered, "First Last". */
  displayName: string
  firstName: string
  lastName: string
  /** Version of the terms the user accepted, for example "2026-12". */
  termsVersion: string
  city?: string
  country?: string
  industry?: string
  phone?: string
  businessStage?: string
  faithTradition?: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface GoogleOAuthRequest {
  idToken: string
}

export interface AppleOAuthRequest {
  identityToken: string
  nonce?: string
  displayName?: string
}

export interface RefreshTokenRequest {
  refreshToken: string
}

export interface OtpSendRequest {
  phone: string
}

export interface OtpVerifyRequest {
  phone: string
  code: string
  displayName?: string
}

export interface LogoutRequest {
  refreshToken: string
  allSessions?: boolean
}

export interface PasswordResetRequestInput {
  email?: string
  phone?: string
}

export interface PasswordResetRequestResponse {
  accepted: boolean
}

export interface PasswordResetInput {
  email: string
  code: string
  newPassword: string
}

export interface PasswordResetResponse {
  /** True once the password has been changed. */
  reset: boolean
}

export interface ChangePasswordInput {
  currentPassword: string
  newPassword: string
}

export interface EmailVerifyInput {
  code: string
}

export interface EmailVerifyResponse {
  verified: boolean
}

export interface ResendEmailVerificationResponse {
  sent: boolean
  alreadyVerified: boolean
  expiresInSeconds: number
}

export interface EmailChangeRequestInput {
  newEmail: string
  /** The member's current password, required before a change is requested. */
  currentPassword: string
}

export interface EmailChangeConfirmInput {
  token: string
}

export interface PhoneChangeSendOtpInput {
  newPhone: string
  /** The member's current password, required before a change is requested. */
  currentPassword: string
}

export interface PhoneChangeVerifyInput {
  newPhone: string
  code: string
}

export interface AuthSessionInfo {
  id: string
  deviceName?: string
  userAgent?: string
  ipAddress?: string
  location?: string
  lastActiveAt: string
  createdAt?: string
  isCurrent: boolean
}

// Two-step sign-in (/auth/login/2fa*, /auth/2fa*)

export interface CompleteTwoFactorLoginRequest {
  challengeToken: string
  code: string
}

export interface TwoFactorChallengeRequest {
  challengeToken: string
}

export interface TwoFactorChallengeResponse {
  /** Returned by the resend call; use it for the next code. */
  challengeToken: string
}

export type TwoFactorMethod = 'APP' | 'SMS'

/**
 * GET /auth/2fa publishes no response schema. These fields are a guess from the
 * endpoint description (on or off, how, backup codes left). Verify against the backend.
 */
export interface TwoFactorStatus {
  enabled: boolean
  method?: TwoFactorMethod
  backupCodesRemaining?: number
}

export interface StartTwoFactorRequest {
  method: TwoFactorMethod
  currentPassword?: string
}

/** POST /auth/2fa/setup publishes no response schema (guessed fields). */
export interface StartTwoFactorResponse {
  secret?: string
  otpauthUrl?: string
  [key: string]: unknown
}

export interface TwoFactorCodeRequest {
  code: string
}

export interface TwoFactorPasswordRequest {
  currentPassword?: string
}

// Admin MFA (/auth/mfa/*)

export interface SetupMfaRequest {
  currentPassword: string
}

export interface SetupMfaResponse {
  secret: string
  otpauthUrl: string
}

export interface TotpRequest {
  totp: string
}

export interface MfaStatusResponse {
  enabled: boolean
}

export interface MfaTokenResponse {
  mfaToken: string
}

// Password reset code check and email change code (/auth/password/reset/check, /auth/email/change/verify)

export interface CheckResetCodeRequest {
  email?: string
  phone?: string
  code: string
}

export interface CheckResetCodeResponse {
  valid: boolean
  expiresInSeconds: number
}

export interface ConfirmEmailChangeCodeRequest {
  code: string
}

export interface ConfirmEmailChangeCodeResponse {
  updated: boolean
}
