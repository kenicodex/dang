import { create } from './zustand'

/** What the user has done to one post on this device, shown before the server confirms it. */
export interface EngagementOverride {
  liked?: boolean
  saved?: boolean
  reposted?: boolean
}

export interface EngagementState {
  /** Per-post overrides. An entry wins over the server field until the queue confirms it. */
  overrides: Record<string, EngagementOverride>
  /** Merges a patch into one post's override. Does nothing when nothing changes. */
  setOverride: (postId: string, patch: EngagementOverride) => void
}

export const useEngagementStore = create<EngagementState>((set, get) => ({
  overrides: {},
  setOverride: (postId, patch) => {
    const current = get().overrides[postId] ?? {}
    const changed = (Object.keys(patch) as (keyof EngagementOverride)[]).some(
      (key) => current[key] !== patch[key],
    )
    if (!changed) return
    set({
      overrides: {
        ...get().overrides,
        [postId]: { ...current, ...patch },
      },
    })
  },
}))
