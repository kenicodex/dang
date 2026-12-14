/**
 * Optimistic like, save and repost for every post card.
 *
 * A tap updates the UI at once (through the engagement store). Requests for one post and one
 * action run one at a time, in order. Taps made while a request is in flight are merged into
 * the latest intent, so the server only receives the state the user ends on. If the backend
 * rejects a request, that action returns to the last state the server confirmed, later taps in
 * its queue are dropped, and the user sees an error.
 *
 * Repost has no undo: the API needs the repost id to remove one, and post responses do not
 * return it. So a repost is one-way, and a second tap only says it is already reposted.
 */
import { ApiError } from '@/api/client'
import { postsApi } from '@/api/services/posts.service'
import {
  useEngagementStore,
  type EngagementOverride,
} from '@/store/useEngagementStore'
import { useUIStore } from '@/store/useUIStore'

export type EngagementKind = 'liked' | 'saved' | 'reposted'

interface QueueEntry {
  /** State the server has confirmed. */
  confirmed: boolean
  /** State the user currently wants. */
  desired: boolean
  /** True while a request for this post and action is in flight. */
  running: boolean
}

const entries = new Map<string, QueueEntry>()

const keyOf = (postId: string, kind: EngagementKind) => `${kind}:${postId}`

const SEND: Record<
  EngagementKind,
  (postId: string, on: boolean) => Promise<void>
> = {
  liked: (id, on) =>
    on ? postsApi.addReaction(id, 'LIKE') : postsApi.removeReaction(id, 'LIKE'),
  saved: (id, on) => (on ? postsApi.savePost(id) : postsApi.unsavePost(id)),
  reposted: (id) => postsApi.repostPost(id),
}

const FAILURE: Record<EngagementKind, string> = {
  liked: 'Could not update this like. Please try again.',
  saved: 'Could not update saved posts. Please try again.',
  reposted: 'Could not repost. Please try again.',
}

function setOverride(postId: string, kind: EngagementKind, value: boolean) {
  const patch: EngagementOverride = { [kind]: value }
  useEngagementStore.getState().setOverride(postId, patch)
}

function toast(message: string, type: 'success' | 'error' | 'info') {
  useUIStore.getState().showToast(message, type)
}

/**
 * Applies one tap. `current` is the state the card shows now, which becomes the
 * baseline the first time a post is queued for this action.
 */
export function engage(
  postId: string,
  kind: EngagementKind,
  current: boolean,
): void {
  const key = keyOf(postId, kind)
  let entry = entries.get(key)
  if (!entry) {
    entry = { confirmed: current, desired: current, running: false }
    entries.set(key, entry)
  }
  if (kind === 'reposted') {
    if (entry.desired) {
      toast('You already reposted this.', 'info')
      return
    }
    toast('Reposted to your profile.', 'success')
  }
  entry.desired = !entry.desired
  setOverride(postId, kind, entry.desired)
  if (!entry.running) void drain(postId, kind, entry)
}

async function drain(postId: string, kind: EngagementKind, entry: QueueEntry) {
  entry.running = true
  try {
    while (entry.desired !== entry.confirmed) {
      const target = entry.desired
      try {
        await SEND[kind](postId, target)
        entry.confirmed = target
      } catch (err) {
        // Roll back to the confirmed state and drop taps queued after the failed request.
        entry.desired = entry.confirmed
        setOverride(postId, kind, entry.confirmed)
        toast(err instanceof ApiError ? err.message : FAILURE[kind], 'error')
        break
      }
    }
  } finally {
    entry.running = false
    if (entry.desired === entry.confirmed) entries.delete(keyOf(postId, kind))
  }
}

export const toggleLike = (postId: string, liked: boolean) =>
  engage(postId, 'liked', liked)

export const toggleSave = (postId: string, saved: boolean) =>
  engage(postId, 'saved', saved)

export const repostPost = (postId: string, reposted: boolean) =>
  engage(postId, 'reposted', reposted)

/** Test helper: forget all queued state. */
export function resetEngagementQueue(): void {
  entries.clear()
}
