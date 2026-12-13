/**
 * Optimistic like/unlike with a per-post queue and rollback.
 *
 * Each tap updates the UI at once. Requests for a post run one at a time, in order.
 * Taps made while a request is in flight are merged into the latest intent, so the server
 * only receives the state the user ends on. If the backend rejects a request, the post
 * returns to the last state the server confirmed, later taps in the queue are dropped,
 * and the user sees an error.
 */
import { ApiError } from '@/api/client'
import { postsApi } from '@/api/services/posts.service'
import { useEngagementStore } from '@/store/useEngagementStore'
import { useUIStore } from '@/store/useUIStore'

interface QueueEntry {
  /** Liked state the server has confirmed. */
  confirmed: boolean
  /** Liked state the user currently wants. */
  desired: boolean
  /** True while a request for this post is in flight. */
  running: boolean
}

const entries = new Map<string, QueueEntry>()

const LIKE = 'LIKE'

export function toggleLike(postId: string): void {
  let entry = entries.get(postId)
  if (!entry) {
    const liked = useEngagementStore.getState().likedIds.has(postId)
    entry = { confirmed: liked, desired: liked, running: false }
    entries.set(postId, entry)
  }
  entry.desired = !entry.desired
  useEngagementStore.getState().setLiked(postId, entry.desired)
  if (!entry.running) void drain(postId, entry)
}

/** Returns the pending liked state for a post, or undefined when nothing is queued. */
export function pendingLike(postId: string): boolean | undefined {
  return entries.get(postId)?.desired
}

async function drain(postId: string, entry: QueueEntry): Promise<void> {
  entry.running = true
  try {
    while (entry.desired !== entry.confirmed) {
      const target = entry.desired
      try {
        if (target) await postsApi.addReaction(postId, LIKE)
        else await postsApi.removeReaction(postId, LIKE)
        entry.confirmed = target
      } catch (err) {
        // Revert to the confirmed state and drop taps queued after the failed request.
        entry.desired = entry.confirmed
        useEngagementStore.getState().setLiked(postId, entry.confirmed)
        const message =
          err instanceof ApiError
            ? err.message
            : 'Could not update this like. Please try again.'
        useUIStore.getState().showToast(message, 'error')
        break
      }
    }
  } finally {
    entry.running = false
    if (entry.desired === entry.confirmed) entries.delete(postId)
  }
}

/** Test helper: forget all queued state. */
export function resetEngagementQueue(): void {
  entries.clear()
}
