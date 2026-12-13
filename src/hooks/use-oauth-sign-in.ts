import * as AppleAuthentication from 'expo-apple-authentication'
import { useRouter } from 'expo-router'
import { Platform } from 'react-native'

import { ApiError } from '@/api/client'
import {
  useLoginWithAppleMutation,
  useLoginWithGoogleMutation,
} from '@/api/hooks/auth.hooks'
import { signInWithGoogle } from '@/lib/googleAuth'
import { useUIStore } from '@/store'

/** Shared Apple / Google sign-in-or-register handlers for the auth chooser screens. */
const NONCE_CHARS =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'

/**
 * Apple requires a nonce of at least 16 characters. This makes 32 characters, using the
 * platform's secure random source when it is available.
 */
function makeNonce(length = 32): string {
  const bytes = new Uint8Array(length)
  const cryptoApi = (globalThis as { crypto?: Crypto }).crypto
  if (cryptoApi?.getRandomValues) {
    cryptoApi.getRandomValues(bytes)
  } else {
    for (let i = 0; i < length; i++) bytes[i] = Math.floor(Math.random() * 256)
  }
  return Array.from(bytes, (b) => NONCE_CHARS[b % NONCE_CHARS.length]).join('')
}

export function useOAuthSignIn() {
  const router = useRouter()
  const showToast = useUIStore((s) => s.showToast)
  const { mutateAsync: loginWithApple, isPending: isApplePending } =
    useLoginWithAppleMutation()
  const { mutateAsync: loginWithGoogle, isPending: isGooglePending } =
    useLoginWithGoogleMutation()

  /** Sign in with Apple is only offered on iOS; Android has no Apple auth provider. */
  const appleAvailable = Platform.OS === 'ios'

  const handleAppleSignIn = async () => {
    if (!appleAvailable) return
    try {
      if (!(await AppleAuthentication.isAvailableAsync())) {
        showToast('Sign in with Apple is not available on this device.', 'info')
        return
      }
      const nonce = makeNonce()
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
        nonce,
      })
      if (!credential.identityToken)
        throw new Error('Apple did not return an identity token.')
      const displayName = credential.fullName?.givenName
        ? `${credential.fullName.givenName} ${credential.fullName.familyName ?? ''}`.trim()
        : undefined
      await loginWithApple({
        identityToken: credential.identityToken,
        nonce,
        displayName,
      })
      router.replace('/home')
    } catch (err: any) {
      if (err?.code === 'ERR_REQUEST_CANCELED') return
      const message =
        err instanceof ApiError
          ? err.message
          : 'Apple sign-in failed. Please try again.'
      showToast(message, 'error')
    }
  }

  const handleGoogleSignIn = async () => {
    try {
      const idToken = await signInWithGoogle()
      if (!idToken) return
      await loginWithGoogle({ idToken })
      router.replace('/home')
    } catch (err: any) {
      if (err?.code === 'SIGN_IN_CANCELLED' || err?.code === '-5') return
      const message =
        err instanceof ApiError
          ? err.message
          : 'Google sign-in failed. Please try again.'
      showToast(message, 'error')
    }
  }

  return {
    appleAvailable,
    handleAppleSignIn,
    handleGoogleSignIn,
    isLoading: isApplePending || isGooglePending,
  }
}
