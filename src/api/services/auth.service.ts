import { toArray } from '@/api/normalize'
import type { ApiClientInterface } from '@/api/client'
import { apiClient } from '@/api/client'
import type {
  AppleOAuthRequest,
  AuthSessionInfo,
  AuthTokenResponse,
  ChangePasswordInput,
  EmailChangeConfirmInput,
  EmailChangeRequestInput,
  EmailVerifyInput,
  EmailVerifyResponse,
  GoogleOAuthRequest,
  ResendEmailVerificationResponse,
  LoginRequest,
  LogoutRequest,
  OtpSendRequest,
  OtpVerifyRequest,
  PasswordResetInput,
  PasswordResetRequestInput,
  PasswordResetRequestResponse,
  PasswordResetResponse,
  PhoneChangeSendOtpInput,
  PhoneChangeVerifyInput,
  RefreshTokenRequest,
  RegisterRequest,
  CompleteTwoFactorLoginRequest,
  TwoFactorChallengeRequest,
  TwoFactorChallengeResponse,
  TwoFactorStatus,
  StartTwoFactorRequest,
  StartTwoFactorResponse,
  TwoFactorCodeRequest,
  TwoFactorPasswordRequest,
  SetupMfaRequest,
  SetupMfaResponse,
  TotpRequest,
  MfaStatusResponse,
  MfaTokenResponse,
  CheckResetCodeRequest,
  CheckResetCodeResponse,
  ConfirmEmailChangeCodeRequest,
  ConfirmEmailChangeCodeResponse,
} from '@/types/auth'

export interface AuthService {
  register: (input: RegisterRequest) => Promise<AuthTokenResponse>
  login: (input: LoginRequest) => Promise<AuthTokenResponse>
  loginWithGoogle: (input: GoogleOAuthRequest) => Promise<AuthTokenResponse>
  loginWithApple: (input: AppleOAuthRequest) => Promise<AuthTokenResponse>
  refreshToken: (input: RefreshTokenRequest) => Promise<AuthTokenResponse>
  sendOtp: (input: OtpSendRequest) => Promise<void>
  verifyOtp: (input: OtpVerifyRequest) => Promise<AuthTokenResponse>
  logout: (input: LogoutRequest) => Promise<void>
  requestPasswordReset: (
    input: PasswordResetRequestInput,
  ) => Promise<PasswordResetRequestResponse>
  resetPassword: (input: PasswordResetInput) => Promise<PasswordResetResponse>
  changePassword: (input: ChangePasswordInput) => Promise<void>
  verifyEmail: (input: EmailVerifyInput) => Promise<EmailVerifyResponse>
  resendEmailVerification: () => Promise<ResendEmailVerificationResponse>
  requestEmailChange: (input: EmailChangeRequestInput) => Promise<void>
  confirmEmailChange: (input: EmailChangeConfirmInput) => Promise<void>
  requestPhoneChange: (input: PhoneChangeSendOtpInput) => Promise<void>
  confirmPhoneChange: (input: PhoneChangeVerifyInput) => Promise<void>
  listSessions: () => Promise<AuthSessionInfo[]>
  revokeSession: (id: string) => Promise<void>
  revokeOtherSessions: () => Promise<void>
  // Two-step sign-in
  completeTwoFactorLogin: (
    input: CompleteTwoFactorLoginRequest,
  ) => Promise<AuthTokenResponse>
  resendTwoFactorCode: (
    input: TwoFactorChallengeRequest,
  ) => Promise<TwoFactorChallengeResponse>
  getTwoFactorStatus: () => Promise<TwoFactorStatus>
  startTwoFactorSetup: (
    input: StartTwoFactorRequest,
  ) => Promise<StartTwoFactorResponse>
  enableTwoFactor: (input: TwoFactorCodeRequest) => Promise<void>
  disableTwoFactor: (input: TwoFactorPasswordRequest) => Promise<void>
  regenerateBackupCodes: (input: TwoFactorPasswordRequest) => Promise<void>
  // Admin MFA
  setupMfa: (input: SetupMfaRequest) => Promise<SetupMfaResponse>
  enableMfa: (input: TotpRequest) => Promise<MfaStatusResponse>
  verifyMfa: (input: TotpRequest) => Promise<MfaTokenResponse>
  disableMfa: (input: TotpRequest) => Promise<MfaStatusResponse>
  // Reset and email-change codes
  checkPasswordResetCode: (
    input: CheckResetCodeRequest,
  ) => Promise<CheckResetCodeResponse>
  confirmEmailChangeCode: (
    input: ConfirmEmailChangeCodeRequest,
  ) => Promise<ConfirmEmailChangeCodeResponse>
}

export function createAuthService(
  client: ApiClientInterface = apiClient,
): AuthService {
  return {
    register: (input) => client.post('/auth/register', input, { auth: false }),
    login: (input) => client.post('/auth/login', input, { auth: false }),
    loginWithGoogle: (input) =>
      client.post('/auth/oauth/google', input, { auth: false }),
    loginWithApple: (input) =>
      client.post('/auth/oauth/apple', input, { auth: false }),
    refreshToken: (input) =>
      client.post('/auth/token/refresh', input, { auth: false }),
    sendOtp: (input) => client.post('/auth/otp/send', input, { auth: false }),
    verifyOtp: (input) =>
      client.post('/auth/otp/verify', input, { auth: false }),
    logout: (input) => client.post('/auth/logout', input),
    requestPasswordReset: (input) =>
      client.post('/auth/password/reset-request', input, { auth: false }),
    resetPassword: (input) =>
      client.post('/auth/password/reset', input, { auth: false }),
    changePassword: (input) => client.patch('/auth/password', input),
    // [Member] endpoints — require the caller's session, unlike most other /auth/* calls.
    verifyEmail: (input) => client.post('/auth/email/verify', input),
    resendEmailVerification: () => client.post('/auth/email/verify/resend'),
    requestEmailChange: (input) => client.post('/auth/email/change', input),
    confirmEmailChange: (input) =>
      client.post('/auth/email/confirm-change', input, { auth: false }),
    requestPhoneChange: (input) =>
      client.post('/auth/phone/change/send-otp', input),
    confirmPhoneChange: (input) =>
      client.post('/auth/phone/change/verify-otp', input),
    listSessions: () => client.get('/auth/sessions').then((v) => toArray(v)),
    revokeSession: (id) => client.delete(`/auth/sessions/${id}`),
    revokeOtherSessions: () => client.post('/auth/sessions/revoke-others'),
    completeTwoFactorLogin: (input) =>
      client.post('/auth/login/2fa', input, { auth: false }),
    resendTwoFactorCode: (input) =>
      client.post('/auth/login/2fa/resend', input, { auth: false }),
    getTwoFactorStatus: () => client.get('/auth/2fa'),
    startTwoFactorSetup: (input) => client.post('/auth/2fa/setup', input),
    enableTwoFactor: (input) => client.post('/auth/2fa/enable', input),
    disableTwoFactor: (input) => client.post('/auth/2fa/disable', input),
    regenerateBackupCodes: (input) =>
      client.post('/auth/2fa/backup-codes', input),
    setupMfa: (input) => client.post('/auth/mfa/setup', input),
    enableMfa: (input) => client.post('/auth/mfa/enable', input),
    verifyMfa: (input) => client.post('/auth/mfa/verify', input),
    disableMfa: (input) => client.post('/auth/mfa/disable', input),
    checkPasswordResetCode: (input) =>
      client.post('/auth/password/reset/check', input, { auth: false }),
    confirmEmailChangeCode: (input) =>
      client.post('/auth/email/change/verify', input),
  }
}

export const authApi: AuthService = createAuthService()
