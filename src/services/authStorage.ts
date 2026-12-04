import { Platform } from 'react-native'
import * as SecureStore from 'expo-secure-store'

const ACCESS_TOKEN_KEY = 'dang.auth.accessToken'
const REFRESH_TOKEN_KEY = 'dang.auth.refreshToken'

/**
 * Keychain-backed on iOS/Android. expo-secure-store has no web implementation,
 * so on web the tokens go to localStorage; otherwise a page refresh would sign the user out.
 */
const webStorage = {
  get: async (key: string) => (typeof window !== 'undefined' ? window.localStorage.getItem(key) : null),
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
  async clearSession(): Promise<void> {
    await storage.remove(ACCESS_TOKEN_KEY)
    await storage.remove(REFRESH_TOKEN_KEY)
  },
}
