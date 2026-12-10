import { useUIStore } from '@/store/useUIStore'

/** Gives a visible response for a button whose feature is not built yet, so taps never look broken. */
export function comingSoon(feature: string) {
  useUIStore.getState().showToast(`${feature} is coming soon.`, 'info')
}
