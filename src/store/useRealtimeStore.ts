import { create } from './zustand'

interface RealtimeState {
  /** New posts reported by `space.posts.new`, per space id, since the feed was last refreshed. */
  newPosts: Record<string, number>
  addNewPosts: (spaceId: string) => void
  clearNewPosts: (spaceId: string) => void
}

export const useRealtimeStore = create<RealtimeState>((set) => ({
  newPosts: {},
  addNewPosts: (spaceId) =>
    set((state) => ({
      newPosts: {
        ...state.newPosts,
        [spaceId]: (state.newPosts[spaceId] ?? 0) + 1,
      },
    })),
  clearNewPosts: (spaceId) =>
    set((state) => {
      const next = { ...state.newPosts }
      delete next[spaceId]
      return { newPosts: next }
    }),
}))
