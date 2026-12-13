import AsyncStorage from '@react-native-async-storage/async-storage'

import type { AppearancePreference } from '@/theme/themes'
import { create } from './zustand'

const STORAGE_KEY = 'dang.appearance'
const VALUES: readonly AppearancePreference[] = ['system', 'light', 'dark']

interface AppearanceState {
  preference: AppearancePreference
  setPreference: (preference: AppearancePreference) => void
  /** Loads the saved choice once at launch. Missing or unknown values keep "system". */
  hydrate: () => Promise<void>
}

export const useAppearanceStore = create<AppearanceState>((set) => ({
  preference: 'system',
  setPreference: (preference) => {
    set({ preference })
    AsyncStorage.setItem(STORAGE_KEY, preference).catch(() => undefined)
  },
  hydrate: async () => {
    const saved = await AsyncStorage.getItem(STORAGE_KEY).catch(() => null)
    if (saved && (VALUES as readonly string[]).includes(saved)) {
      set({ preference: saved as AppearancePreference })
    }
  },
}))
