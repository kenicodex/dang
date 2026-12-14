import { useEngagementStore } from '@/store/useEngagementStore'
import { repostPost, toggleLike, toggleSave } from '@/lib/engagementQueue'

interface EngagementTarget {
  id: string
  hasLiked?: boolean
  hasBookmarked?: boolean
  likeCount?: number
}

/**
 * The state a post card shows, and its tap handlers. Taps update the UI at once; the queue
 * sends them to the server in order. An override from the queue wins over the server field.
 */
export function usePostEngagement(post: EngagementTarget) {
  const override = useEngagementStore((s) => s.overrides[post.id])
  const serverLiked = !!post.hasLiked
  const liked = override?.liked ?? serverLiked
  const saved = override?.saved ?? !!post.hasBookmarked
  const reposted = override?.reposted ?? false
  // Keep the count in step with an optimistic like until the server count catches up.
  const delta = liked === serverLiked ? 0 : liked ? 1 : -1
  const likeCount = Math.max(0, (post.likeCount ?? 0) + delta)

  return {
    liked,
    saved,
    reposted,
    likeCount,
    like: () => toggleLike(post.id, liked),
    save: () => toggleSave(post.id, saved),
    repost: () => repostPost(post.id, reposted),
  }
}
