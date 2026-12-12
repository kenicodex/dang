import { Platform } from 'react-native'
import * as SecureStore from 'expo-secure-store'
import AsyncStorage from '@react-native-async-storage/async-storage'

const ACCESS_TOKEN_KEY = 'dang.auth.accessToken'
const REFRESH_TOKEN_KEY = 'dang.auth.refreshToken'
const CACHED_USER_KEY = 'dang.auth.cachedUser'

/** Slim user kept on device so the app can route instantly on launch. Full profile is refreshed from the API. */
export interface CachedUser {
  id: string
  displayName: string
  handle: string
  email: string
  avatarUrl?: string
  role: string
  membershipTier: string
  isVerified: boolean
  onboardingCompleted: boolean
}

/**
 * Keychain-backed on iOS/Android. expo-secure-store has no web implementation,
 * so on web the tokens go to localStorage; otherwise a page refresh would sign the user out.
 */
const webStorage = {
  get: async (key: string) =>
    typeof window !== 'undefined' ? window.localStorage.getItem(key) : null,
  set: async (key: string, value: string) => {
    if (typeof window !== 'undefined') window.localStorage.setItem(key, value)
  },
  remove: async (key: string) => {
    if (typeof window !== 'undefined') window.localStorage.removeItem(key)
  },
}

const nativeStorage = {
  get: (key: string) => SecureStore.getItemAsync(key),
  set: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  remove: (key: string) => SecureStore.deleteItemAsync(key),
}

const storage = Platform.OS === 'web' ? webStorage : nativeStorage

/**
 * The cached user is profile data, not a credential, so it lives in AsyncStorage.
 * Tokens stay in secure storage.
 */
const userStorage = {
  get: (key: string) => AsyncStorage.getItem(key),
  set: (key: string, value: string) => AsyncStorage.setItem(key, value),
  remove: (key: string) => AsyncStorage.removeItem(key),
}

export const authStorage = {
  async getAccessToken(): Promise<string | undefined> {
    return (await storage.get(ACCESS_TOKEN_KEY)) ?? undefined
  },
  async getRefreshToken(): Promise<string | undefined> {
    return (await storage.get(REFRESH_TOKEN_KEY)) ?? undefined
  },
  async setSession(accessToken: string, refreshToken: string): Promise<void> {
    await storage.set(ACCESS_TOKEN_KEY, accessToken)
    await storage.set(REFRESH_TOKEN_KEY, refreshToken)
  },
  async getCachedUser(): Promise<CachedUser | undefined> {
    const raw = await userStorage.get(CACHED_USER_KEY)
    if (!raw) return undefined
    try {
      return JSON.parse(raw) as CachedUser
    } catch {
      return undefined
    }
  },
  async setCachedUser(user: CachedUser): Promise<void> {
    await userStorage.set(CACHED_USER_KEY, JSON.stringify(user))
  },
  async clearSession(): Promise<void> {
    await storage.remove(ACCESS_TOKEN_KEY)
    await storage.remove(REFRESH_TOKEN_KEY)
    await userStorage.remove(CACHED_USER_KEY)
    // Older builds kept the cached user in secure storage; clear that copy too.
    await storage.remove(CACHED_USER_KEY)
  },
}
