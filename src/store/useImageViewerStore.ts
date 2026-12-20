import { create } from './zustand'

export interface ImageViewerState {
  /** Image URLs being viewed, or null when the viewer is closed. */
  urls: string[] | null
  index: number
  open: (urls: string[], index?: number) => void
  close: () => void
}

/** Full-screen image viewer. Open it from anywhere; ImageViewerHost renders it. */
export const useImageViewerStore = create<ImageViewerState>((set) => ({
  urls: null,
  index: 0,
  open: (urls, index = 0) => {
    const safe = urls.filter(Boolean)
    if (safe.length === 0) return
    set({ urls: safe, index: Math.min(Math.max(index, 0), safe.length - 1) })
  },
  close: () => set({ urls: null, index: 0 }),
}))
