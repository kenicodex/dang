import { Platform } from 'react-native'
import { GoogleSignin } from '@react-native-google-signin/google-signin'

let configured = false

export class GoogleSignInNotConfiguredError extends Error {}

/**
 * The native Google SDK crashes when configured without client IDs. Builds made without
 * the EAS environment variables (the `.env` file is not uploaded) must fail with a
 * normal error instead.
 */
function ensureConfigured() {
  if (configured) return
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID
  if (!webClientId || (Platform.OS === 'ios' && !iosClientId)) {
    throw new GoogleSignInNotConfiguredError(
      'Google sign-in is not set up for this build yet.',
    )
  }
  GoogleSignin.configure({ webClientId, iosClientId })
  configured = true
}

/** Resolves with a Google ID token, or null if the user cancelled. Throws on a real failure. */
export async function signInWithGoogle(): Promise<string | null> {
  ensureConfigured()
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true })
  const response = await GoogleSignin.signIn()
  if (response.type !== 'success') return null
  if (!response.data.idToken)
    throw new Error('Google did not return an identity token.')
  return response.data.idToken
}
