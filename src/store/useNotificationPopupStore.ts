import type { NotificationItem } from '@/types/notifications'
import { create } from './zustand'

interface NotificationPopupState {
  /** The notification currently shown in the banner, or null when hidden. */
  current: NotificationItem | null
  show: (item: NotificationItem) => void
  dismiss: () => void
}

export const useNotificationPopupStore = create<NotificationPopupState>(
  (set) => ({
    current: null,
    show: (item) => set({ current: item }),
    dismiss: () => set({ current: null }),
  }),
)
