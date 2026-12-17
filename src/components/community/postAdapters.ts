import { timeAgo } from '@/lib/time'
import type {
  Post as ApiPost,
  PostModerationStatus as ApiPostModerationStatus,
} from '@/api/services/posts.service'
import type {
  Post as LegacyPost,
  PostAttachment,
  PostModerationStatus,
  Reply,
} from '@/types/community'

const STATUS_MAP: Record<ApiPostModerationStatus, PostModerationStatus> = {
  PENDING: 'pending',
  PUBLISHED: 'approved',
  REJECTED: 'rejected',
}

const ATTACHMENT_TYPE: Partial<
  Record<ApiPost['contentType'], PostAttachment['type']>
> = {
  VIDEO: 'video',
  AUDIO: 'audio',
}

// Text-only types carry no media. Any other post with a media URL is a photo.
function attachmentsFor(post: ApiPost): PostAttachment[] | undefined {
  const urls = post.mediaUrl ? [post.mediaUrl] : (post.mediaUrls ?? [])
  if (urls.length === 0) return undefined
  const type = ATTACHMENT_TYPE[post.contentType] ?? 'image'
  return urls.map((url, index) => ({
    id: `${post.id}-${index}`,
    type,
    url,
  }))
}

/**
 * The live `/posts` API never confirmed a response schema for author info or
 * engagement counts (likes/replies/reposts), so those render as absent/zero here
 * until the real contract is known — this only adapts the fields we do have.
 */
export function toLegacyPost(post: ApiPost): LegacyPost {
  return {
    id: post.id,
    channelId: post.spaceId,
    threadId: post.parentId,
    authorId: post.authorId ?? post.author?.id,
    author: post.author
      ? {
          id: post.author.id,
          displayName: post.author.displayName,
          handle: post.author.handle ?? '',
          avatarUrl: post.author.avatarUrl ?? undefined,
        }
      : undefined,
    content: post.body,
    isAnonymous: post.isAnonymous,
    isPinned: post.isPinned ?? false,
    likeCount: post.reactionCounts?.LIKE ?? 0,
    replyCount: post.replyCount ?? 0,
    repostCount: post.repostCount ?? 0,
    hasLiked: post.likedByMe ?? false,
    hasBookmarked: post.savedByMe ?? false,
    timeAgo: timeAgo(post.createdAt),
    attachments: attachmentsFor(post),
    live: post.live ?? null,
    moderationStatus: STATUS_MAP[post.moderationStatus] ?? 'pending',
    createdAt: new Date(post.createdAt),
    updatedAt: new Date(post.updatedAt),
  }
}

/** Builds a nested reply tree from the flat `parentId`-linked list `GET /posts/{id}/thread` returns. */
export function buildReplyTree(rootId: string, posts: ApiPost[]): Reply[] {
  const byParent = new Map<string, ApiPost[]>()
  // A reply whose parent is not in this thread is shown under the root, not dropped.
  const ids = new Set(posts.map((post) => post.id))
  posts.forEach((post) => {
    const parent =
      post.parentId && ids.has(post.parentId) ? post.parentId : rootId
    const list = byParent.get(parent) ?? []
    list.push(post)
    byParent.set(parent, list)
  })

  function build(parentId: string): Reply[] {
    return (byParent.get(parentId) ?? []).map((post) => ({
      id: post.id,
      postId: rootId,
      parentReplyId:
        post.parentId && post.parentId !== rootId ? post.parentId : undefined,
      authorId: post.authorId ?? post.author?.id,
      author: post.author
        ? {
            id: post.author.id,
            displayName: post.author.displayName,
            handle: post.author.handle ?? '',
            avatarUrl: post.author.avatarUrl ?? undefined,
          }
        : undefined,
      content: post.body,
      isAnonymous: post.isAnonymous,
      likeCount: post.reactionCounts?.LIKE ?? 0,
      hasLiked: post.likedByMe ?? false,
      timeAgo: timeAgo(post.createdAt),
      replies: build(post.id),
      createdAt: new Date(post.createdAt),
      updatedAt: new Date(post.updatedAt),
    }))
  }

  return build(rootId)
}
