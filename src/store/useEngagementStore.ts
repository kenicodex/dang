import { create } from './zustand'

export interface EngagementState {
  /** Posts the user has liked on this device. Shared by every screen, so they always agree. */
  likedIds: Set<string>
  /** Sets the liked state for one post. Used for optimistic updates and rollbacks. */
  setLiked: (postId: string, liked: boolean) => void
}

export const useEngagementStore = create<EngagementState>((set, get) => ({
  likedIds: new Set<string>(),
  setLiked: (postId, liked) => {
    const current = get().likedIds
    if (current.has(postId) === liked) return
    const next = new Set(current)
    if (liked) next.add(postId)
    else next.delete(postId)
    set({ likedIds: next })
  },
}))
