import { unregisterPush } from '@/lib/push/pushService'
import { disconnectChat } from '@/lib/chat/chatClient'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { ApiError, setUnauthorizedHandler } from '@/api/client'
import { authApi } from '@/api/services/auth.service'
import { usersApi } from '@/api/services/users.service'
import { authStorage } from '@/services/authStorage'
import { mapAuthApiUser } from '@/services/mapAuthUser'
import { useAuthStore } from '@/store/useAuthStore'
import type {
  AuthSessionInfo,
  AuthUser,
  AuthTokenResponse,
  ChangePasswordInput,
  PasswordResetInput,
} from '@/types/auth'

export const authKeys = {
  sessions: ['auth', 'sessions'] as const,
}

async function completeSession(response: AuthTokenResponse) {
  await authStorage.setSession(response.accessToken, response.refreshToken)
  const user = mapAuthApiUser(response.user)
  useAuthStore.setState((prev) => ({
    ...prev,
    user,
    isAuthenticated: true,
    accessToken: response.accessToken,
  }))
  return user
}

async function performLogout(allSessions?: boolean) {
  // Stop this device getting pushes for the signed-out account.
  await unregisterPush().catch(() => undefined)
  const refreshToken = await authStorage.getRefreshToken()
  if (refreshToken) {
    try {
      await authApi.logout({ refreshToken, allSessions })
    } catch {
      // best-effort — still clear the local session even if the server call fails
    }
  }
  await authStorage.clearSession()
  await disconnectChat().catch(() => undefined)
  useAuthStore.setState((prev) => ({
    ...prev,
    user: null,
    isAuthenticated: false,
    accessToken: null,
    subscriptionTier: null,
  }))
}

let refreshInFlight: Promise<string | undefined> | null = null

/**
 * Exchanges the stored refresh token for a new access token. Concurrent callers share one request,
 * so several 401s at once don't rotate the refresh token more than once.
 * Only a rejected refresh token (401/403) ends the session; network errors keep it so the user stays signed in.
 */
export function refreshAccessToken(): Promise<string | undefined> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      const refreshToken = await authStorage.getRefreshToken()
      if (!refreshToken) return undefined
      try {
        const response = await authApi.refreshToken({ refreshToken })
        // Save the new tokens first. The session stays valid even if the refresh response has no user payload.
        await authStorage.setSession(
          response.accessToken,
          response.refreshToken,
        )
        useAuthStore.setState((prev) => ({
          ...prev,
          accessToken: response.accessToken,
          isAuthenticated: true,
        }))
        return response.accessToken
      } catch (err) {
        if (
          err instanceof ApiError &&
          (err.status === 401 || err.status === 403)
        ) {
          await authStorage.clearSession()
          useAuthStore.setState((prev) => ({
            ...prev,
            user: null,
            isAuthenticated: false,
            accessToken: null,
          }))
        }
        return undefined
      } finally {
        refreshInFlight = null
      }
    })()
  }
  return refreshInFlight
}

/** Keeps only what launch routing and the header need, so it fits in secure storage. */
/**
 * Restores the signed-in user on app launch. If a cached user and a refresh token exist, the app routes
 * immediately from the cache and refreshes the token and profile in the background. Always clears loading.
 */
export async function restoreSession() {
  try {
    const hasRefreshToken = !!(await authStorage.getRefreshToken())
    // The session lasts 7 days from the last refresh. If that window has passed, sign out locally
    // without a network call.
    const expiresAt = hasRefreshToken
      ? await authStorage.getRefreshTokenExpiresAt()
      : undefined
    if (hasRefreshToken && expiresAt !== undefined && expiresAt <= Date.now()) {
      await authStorage.clearSession()
      useAuthStore.setState((prev) => ({
        ...prev,
        user: null,
        isAuthenticated: false,
        accessToken: null,
      }))
      return null
    }
    const cached = hasRefreshToken
      ? await authStorage.getCachedUser()
      : undefined
    if (cached) {
      useAuthStore.setState((prev) => ({
        ...prev,
        user: cached,
        isAuthenticated: true,
      }))
      useAuthStore.getState().setLoading(false)
    }
    const token = await refreshAccessToken()
    if (!token) return null
    // Load the profile separately, so a missing or odd user payload can't drop the session.
    try {
      const apiUser = await usersApi.getMe()
      if (!apiUser) return useAuthStore.getState().user
      const user = mapAuthApiUser(apiUser)
      useAuthStore.setState((prev) => ({
        ...prev,
        user,
        isAuthenticated: true,
      }))
    } catch {
      // Launch continues signed out if the profile cannot be loaded.
    }
    return useAuthStore.getState().user
  } finally {
    useAuthStore.getState().setLoading(false)
  }
}

// Keep the on-device profile in step with the store, so the app shows current details on the next launch.
useAuthStore.subscribe((state, prev) => {
  if (state.user && state.user !== prev.user) {
    void authStorage.setCachedUser(state.user)
  }
})

// Let the API client refresh an expired access token and retry, instead of logging the user out.
setUnauthorizedHandler(refreshAccessToken)

export function useRegisterMutation() {
  return useMutation({
    mutationFn: authApi.register,
    onSuccess: completeSession,
  })
}

export function useLoginMutation() {
  return useMutation({
    mutationFn: authApi.login,
    onSuccess: completeSession,
  })
}

export function useLoginWithGoogleMutation() {
  return useMutation({
    mutationFn: authApi.loginWithGoogle,
    onSuccess: completeSession,
  })
}

export function useLoginWithAppleMutation() {
  return useMutation({
    mutationFn: authApi.loginWithApple,
    onSuccess: completeSession,
  })
}

export function useSendOtpMutation() {
  return useMutation({ mutationFn: authApi.sendOtp })
}

export function useVerifyOtpMutation() {
  return useMutation({
    mutationFn: authApi.verifyOtp,
    onSuccess: completeSession,
  })
}

export function useLogoutMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (allSessions?: boolean) => performLogout(allSessions),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: authKeys.sessions })
    },
  })
}

export function useRequestPasswordResetMutation() {
  return useMutation({ mutationFn: authApi.requestPasswordReset })
}

/** Checks a reset code before the new-password step. Does not use the code up. */
export function useCheckPasswordResetCodeMutation() {
  return useMutation({
    mutationFn: (input: { email: string; code: string }) =>
      authApi.checkPasswordResetCode(input),
  })
}

export function useResetPasswordMutation() {
  return useMutation({
    mutationFn: (input: PasswordResetInput) => authApi.resetPassword(input),
  })
}

export function useChangePasswordMutation() {
  return useMutation({
    mutationFn: (input: ChangePasswordInput) => authApi.changePassword(input),
  })
}

export function useVerifyEmailMutation() {
  return useMutation({ mutationFn: authApi.verifyEmail })
}

export function useResendEmailVerificationMutation() {
  return useMutation({ mutationFn: authApi.resendEmailVerification })
}

export function useRequestEmailChangeMutation() {
  return useMutation({
    mutationFn: (input: { newEmail: string; currentPassword: string }) =>
      authApi.requestEmailChange(input),
  })
}

/** Members confirm the email change with the 6-digit code sent to the new address. */
export function useConfirmEmailChangeCodeMutation() {
  return useMutation({
    mutationFn: (code: string) => authApi.confirmEmailChangeCode({ code }),
  })
}

export function useConfirmEmailChangeMutation() {
  return useMutation({ mutationFn: authApi.confirmEmailChange })
}

export function useRequestPhoneChangeMutation() {
  return useMutation({
    mutationFn: (input: { newPhone: string; currentPassword: string }) =>
      authApi.requestPhoneChange(input),
  })
}

export function useConfirmPhoneChangeMutation() {
  return useMutation({
    mutationFn: ({ newPhone, code }: { newPhone: string; code: string }) =>
      authApi.confirmPhoneChange({ newPhone, code }),
  })
}

export function useSessions(enabled = true) {
  return useQuery({
    queryKey: authKeys.sessions,
    queryFn: () => authApi.listSessions(),
    enabled,
  })
}

export function useRevokeSessionMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const sessions = queryClient.getQueryData<AuthSessionInfo[]>(
        authKeys.sessions,
      )
      const revoked = sessions?.find((session) => session.id === id)
      await authApi.revokeSession(id)
      if (revoked?.isCurrent) {
        await performLogout()
      }
      return id
    },
    onSuccess: (id) => {
      queryClient.setQueryData<AuthSessionInfo[]>(authKeys.sessions, (prev) =>
        prev?.filter((session) => session.id !== id),
      )
    },
  })
}

export function useRevokeOtherSessionsMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => authApi.revokeOtherSessions(),
    onSuccess: () => {
      queryClient.setQueryData<AuthSessionInfo[]>(authKeys.sessions, (prev) =>
        prev?.filter((session) => session.isCurrent),
      )
    },
  })
}
