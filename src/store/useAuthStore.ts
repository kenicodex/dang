import { create } from './zustand'
import type { AuthUser } from '@/types/auth'
import type { SubscriptionTier } from '@/types/subscriptions'

export interface AuthState {
  user: AuthUser | null
  isAuthenticated: boolean
  accessToken: string | null
  subscriptionTier: SubscriptionTier | null
  /** True while the saved session is being checked on app launch. Routing waits for this to become false. */
  isLoading: boolean
  setLoading: (value: boolean) => void
  setUser: (user: AuthUser | null) => void
  setAccessToken: (token: string | null) => void
  setSubscriptionTier: (tier: SubscriptionTier | null) => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  accessToken: null,
  subscriptionTier: null,
  isLoading: true,
  setLoading: (isLoading) => set({ isLoading }),
  setUser: (user) => set({ user, isAuthenticated: !!user }),
  setAccessToken: (accessToken) => set({ accessToken }),
  setSubscriptionTier: (subscriptionTier) => set({ subscriptionTier }),
}))
