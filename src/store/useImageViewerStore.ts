import { create } from './zustand'

/** Optional extra actions for the images in the current set. */
export interface ImageViewerActions {
  /** Deletes the image at this index. Omit to hide Delete. */
  onDelete?: (index: number) => Promise<void>
}

export interface ImageViewerState {
  /** Image URLs being viewed, or null when the viewer is closed. */
  urls: string[] | null
  index: number
  actions: ImageViewerActions
  open: (urls: string[], index?: number, actions?: ImageViewerActions) => void
  close: () => void
}

/** Full-screen image viewer. Open it from anywhere; ImageViewerHost renders it. */
export const useImageViewerStore = create<ImageViewerState>((set) => ({
  urls: null,
  index: 0,
  actions: {},
  open: (urls, index = 0, actions = {}) => {
    const safe = urls.filter(Boolean)
    if (safe.length === 0) return
    set({
      urls: safe,
      index: Math.min(Math.max(index, 0), safe.length - 1),
      actions,
    })
  },
  close: () => set({ urls: null, index: 0, actions: {} }),
}))
