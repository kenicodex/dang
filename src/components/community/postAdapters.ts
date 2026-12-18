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

// Feed responses send `status` (e.g. PUBLISHED); older shapes send `moderationStatus`.
function API_STATUS_FALLBACK(status?: string): ApiPostModerationStatus {
  return status === 'PUBLISHED' || status === 'REJECTED' || status === 'PENDING'
    ? status
    : 'PENDING'
}

const VIDEO_EXT = /\.(mp4|mov|m4v|webm|avi|mkv)(\?|$)/i
const AUDIO_EXT = /\.(m4a|mp3|wav|aac|ogg|caf)(\?|$)/i

/** Media type for one URL: the content type decides first, then the file extension. */
function mediaTypeFor(
  contentType: ApiPost['contentType'],
  url: string,
): PostAttachment['type'] {
  if (contentType === 'VIDEO' || VIDEO_EXT.test(url)) return 'video'
  if (contentType === 'AUDIO' || AUDIO_EXT.test(url)) return 'audio'
  return 'image'
}

/** Every media URL on a post, in order. mediaUrls carries all files; mediaUrl repeats the first. */
export function postMediaUrls(post: ApiPost): string[] {
  return [
    ...new Set(
      [...(post.mediaUrls ?? []), post.mediaUrl].filter((url): url is string =>
        Boolean(url),
      ),
    ),
  ]
}

// Text-only posts carry no media. Every URL becomes one attachment with its own type.
function attachmentsFor(post: ApiPost): PostAttachment[] | undefined {
  const urls = postMediaUrls(post)
  if (urls.length === 0) return undefined
  return urls.map((url, index) => {
    const type = mediaTypeFor(post.contentType, url)
    return {
      id: `${post.id}-${index}`,
      type,
      url,
      // The post cover doubles as the poster frame for the first video.
      thumbnailUrl:
        type === 'video' && index === 0
          ? (post.coverImageUrl ?? undefined)
          : undefined,
    }
  })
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
    // Anonymous posts never expose their author.
    author:
      post.author && !post.isAnonymous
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
    mediaUrls: postMediaUrls(post),
    live: post.live ?? null,
    moderationStatus:
      STATUS_MAP[post.moderationStatus ?? API_STATUS_FALLBACK(post.status)] ??
      'pending',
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
