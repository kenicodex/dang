import { toArray, toCursorPage } from '@/api/normalize'
import type { ApiClientInterface } from '@/api/client'
import { apiClient } from '@/api/client'
import type { Auditable } from '@/types/common'
import type { PostLive } from '@/types/community'

// Request enums below come from the spec's DTOs and query parameters.
export type PostContentType =
  'TEXT' | 'ARTICLE' | 'AUDIO' | 'VIDEO' | 'FAITH_CHRISTIAN' | 'FAITH_MUSLIM'
export type PostMinTier = 'FREE' | 'BABY' | 'BOSS' | 'LEADER' | 'INNER_CIRCLE'
export type PostModerationStatus = 'PENDING' | 'PUBLISHED' | 'REJECTED'
export type PostSort = 'NEW' | 'TRENDING' | 'POPULAR'
export type FeedTab = 'for_you' | 'following'
export type ProfilePostsTab = 'posts' | 'replies' | 'media'
/** Space feed filters. Trending uses `sort=TRENDING`; New is posts from the last 4 hours; Media is posts with photos or videos. */
export type SpacePostsTab = 'new' | 'media'
export type ReactionType = 'LIKE' | 'PRAY' | 'CELEBRATE' | 'SUPPORT'
export type PostThreadSort = 'relevant' | 'recent'
export type PostSearchSort = 'top' | 'latest'

/**
 * The API docs publish no response schema for post endpoints. The fields below
 * are inferred from the request DTOs and the screens. Verify against live responses.
 */
export interface Post extends Auditable {
  spaceId: string
  parentId?: string
  authorId?: string
  contentType: PostContentType
  body: string
  /** Response field used by the profile media tab. Not sent on create. */
  mediaUrl?: string
  isAnonymous: boolean
  isGated: boolean
  minTier?: string
  scheduledFor?: string
  /** Sent by older responses. Newer ones send `status` instead. */
  moderationStatus?: PostModerationStatus
  /** Author summary returned with every post. */
  author?: {
    id: string
    role?: string
    displayName: string
    handle?: string | null
    avatarUrl?: string | null
    badge?: string | null
  }
  /** Set when the host has a live session on this post. Null otherwise. */
  live?: PostLive | null
  replyCount?: number
  repostCount?: number
  saveCount?: number
  viewCount?: number
  reactionCount?: number
  /** Totals per reaction type, for example { LIKE: 4, PRAY: 1 }. */
  reactionCounts?: Partial<Record<ReactionType, number>>
  /** Reaction types the viewer has set on this post. */
  myReactions?: ReactionType[]
  likedByMe?: boolean
  savedByMe?: boolean
  repostedByMe?: boolean
  isPinned?: boolean
  title?: string | null
  hashtags?: string[]
  /** Media URLs for posts with several files. `mediaUrl` is null when this is set. */
  mediaUrls?: string[]
  coverImageUrl?: string | null
  status?: string
  publishedAt?: string | null
  deletedAt?: string | null
  removedAt?: string | null
  isNew?: boolean
  showNewBadge?: boolean
}

/** One item of GET /posts/user/{userId}/reposts: the repost record with the original post inside. */
export interface PostRepost {
  id: string
  userId: string
  postId: string
  /** Quote text added with the repost, or null. */
  comment: string | null
  spaceId: string | null
  space: { id: string; name?: string } | null
  createdAt: string
  post: Post
}

/** POST /posts body. Photos go through POST /uploads first; send their ids here. */
export interface CreatePostInput {
  /** Leave out to post to All Sisters. */
  spaceId?: string
  parentId?: string
  contentType?: PostContentType
  body: string
  mediaUploadIds?: string[]
  isAnonymous?: boolean
  isGated?: boolean
  minTier?: PostMinTier
  scheduledFor?: string
}

export interface PostThread {
  post: Post
  replies: Post[]
}

export interface CursorPaginated<T> {
  items: T[]
  nextCursor?: string
  hasMore?: boolean
}

export interface FeedParams {
  cursor?: string
  limit?: number
  sort?: PostSort
}

export interface HomeFeedParams extends FeedParams {
  tab?: FeedTab
}

export interface UserPostsParams extends FeedParams {
  tab?: ProfilePostsTab
}

export interface SpacePostsParams extends FeedParams {
  tab?: SpacePostsTab
}

export interface SearchPostsParams {
  q?: string
  hashtag?: string
  sort?: PostSearchSort
  from?: 'following'
  near?: 'me'
  spaceId?: string
  dateFrom?: string
  dateTo?: string
}

export interface ThreadParams {
  sort?: PostThreadSort
  cursor?: string
  limit?: number
}

export interface RepostInput {
  spaceId?: string
  comment?: string
}

/** PATCH /posts/{id} body. Photo changes take upload ids, like create. */
export interface UpdatePostInput {
  body?: string
  mediaUploadIds?: string[]
  contentType?: PostContentType
  isGated?: boolean
  minTier?: PostMinTier
}

export interface ReportPostInput {
  reason: string
  comment?: string
}

export type UnmaskReason =
  | 'RISK_TO_LIFE'
  | 'SERIOUS_HARM_TO_OTHERS'
  | 'CHILD_AT_RISK'
  | 'LEGAL_OBLIGATION'

/** PATCH /posts/{id}/unmask body. Admin only. */
export interface UnmaskPostInput {
  reason: UnmaskReason
  justification: string
  confirm: 'UNMASK'
  mfaToken: string
}

export interface RecordViewInput {
  progressPercent?: number
}

export interface RemoveSpacePostInput {
  reason: string
  memberMessage?: string
}

/** One item of GET /posts/reports. Shape not published beyond the reported post. */
export interface PostReport {
  id: string
  postId: string
  reason: string
  comment?: string | null
  post?: Post
  [key: string]: unknown
}

export interface MediaLink {
  url: string
  [key: string]: unknown
}

export interface RecentSearch {
  id: string
  q?: string
  [key: string]: unknown
}

export interface PostsService {
  createPost: (input: CreatePostInput) => Promise<Post>
  listMyPosts: (status?: PostModerationStatus) => Promise<Post[]>
  searchPosts: (params?: SearchPostsParams) => Promise<Post[]>
  listRecentPostSearches: () => Promise<RecentSearch[]>
  clearRecentPostSearches: () => Promise<void>
  removeRecentPostSearch: (searchId: string) => Promise<void>
  getTrending: () => Promise<Post[]>
  getFeed: (params?: HomeFeedParams) => Promise<CursorPaginated<Post>>
  listSpacePosts: (
    spaceId: string,
    params?: SpacePostsParams,
  ) => Promise<CursorPaginated<Post>>
  listUserPosts: (
    userId: string,
    params?: UserPostsParams,
  ) => Promise<CursorPaginated<Post>>
  listUserReposts: (userId: string) => Promise<PostRepost[]>
  listSavedPosts: (params?: FeedParams) => Promise<CursorPaginated<Post>>
  listLikedPosts: (params?: FeedParams) => Promise<CursorPaginated<Post>>
  listMutedMembers: () => Promise<Array<{ id: string; displayName?: string }>>
  muteMember: (userId: string) => Promise<void>
  unmuteMember: (userId: string) => Promise<void>
  getPostThread: (
    id: string,
    params?: ThreadParams,
  ) => Promise<PostThread | undefined>
  hidePost: (id: string) => Promise<void>
  unhidePost: (id: string) => Promise<void>
  savePost: (id: string) => Promise<void>
  unsavePost: (id: string) => Promise<void>
  addReaction: (id: string, type: ReactionType) => Promise<void>
  removeReaction: (id: string, type: ReactionType) => Promise<void>
  deleteAnonymousPost: (id: string) => Promise<void>
  reportPost: (id: string, reason: string, comment?: string) => Promise<void>
  recordView: (id: string, input?: RecordViewInput) => Promise<void>
  getPostMedia: (id: string) => Promise<MediaLink>
  repostPost: (id: string, input?: RepostInput) => Promise<void>
  removeRepost: (repostId: string) => Promise<void>
  updatePost: (id: string, input: UpdatePostInput) => Promise<Post>
  deletePost: (id: string) => Promise<void>
  approvePost: (id: string) => Promise<Post>
  rejectPost: (id: string, reason: string) => Promise<Post>
  pinPost: (id: string) => Promise<void>
  unpinPost: (id: string) => Promise<void>
  /** Space moderator: remove a live post or reply and tell the member why. */
  removePost: (id: string, input: RemoveSpacePostInput) => Promise<void>
  /** Admin / space moderator: posts waiting for review in a space, oldest first. */
  listPendingSpacePosts: (
    spaceId: string,
    params?: FeedParams,
  ) => Promise<CursorPaginated<Post>>
  /** Admin: pending post reports, oldest first. */
  listPostReports: () => Promise<PostReport[]>
  /** Admin: uphold (strike the author) or dismiss a report. */
  resolvePostReport: (
    reportId: string,
    decision: 'upheld' | 'dismissed',
  ) => Promise<void>
  unmaskPost: (
    id: string,
    input: UnmaskPostInput,
  ) => Promise<Post & { authorId: string }>
}

/**
 * Saved and liked lists. The response shape is not published: accept a page of posts, or
 * items that wrap the post as { post }, under items / posts / saves.
 */
function unwrapPostPage(v: unknown): CursorPaginated<Post> {
  const raw = v as {
    items?: unknown[]
    posts?: unknown[]
    saves?: unknown[]
    likes?: unknown[]
    nextCursor?: string
    hasMore?: boolean
  }
  const list = raw?.items ?? raw?.posts ?? raw?.saves ?? raw?.likes
  if (!list) return toCursorPage<Post>(v)
  const items = (list as Array<Post | { post: Post }>).map((item) =>
    'post' in item && item.post ? item.post : (item as Post),
  )
  return { items, nextCursor: raw.nextCursor, hasMore: raw.hasMore }
}

/**
 * GET /posts/{id}/thread. The spec gives no response schema. Clients have seen a flat list of
 * posts (the root plus its replies, linked by parentId) and an object { post, replies }.
 * Both become { post, replies } here, so screens never receive a missing root.
 */
function normalizeThread(id: string, v: unknown): PostThread {
  if (v && typeof v === 'object' && 'post' in v && (v as PostThread).post) {
    const thread = v as Partial<PostThread>
    return { post: thread.post as Post, replies: thread.replies ?? [] }
  }
  const list = Array.isArray(v)
    ? (v as Post[])
    : ((v as { items?: Post[] })?.items ?? [])
  const root = list.find((p) => p.id === id) ?? list.find((p) => !p.parentId)
  if (!root) throw new Error('This post is no longer available.')
  return { post: root, replies: list.filter((p) => p.id !== root.id) }
}

export function createPostsService(
  client: ApiClientInterface = apiClient,
): PostsService {
  return {
    createPost: (input) => client.post('/posts', input),
    listMyPosts: (status) =>
      client
        .get('/posts/mine', status ? { status } : undefined)
        .then((v) => toArray(v)),
    searchPosts: (params) =>
      client.get('/posts/search', params as any).then((v) => toArray(v)),
    listRecentPostSearches: () =>
      client.get('/posts/search/recent').then((v) => toArray<RecentSearch>(v)),
    clearRecentPostSearches: () => client.delete('/posts/search/recent'),
    removeRecentPostSearch: (searchId) =>
      client.delete(`/posts/search/recent/${searchId}`),
    getTrending: () => client.get('/posts/trending').then((v) => toArray(v)),
    getFeed: (params) =>
      client.get('/posts/feed', params as any).then((v) => toCursorPage(v)),
    listSpacePosts: (spaceId, params) =>
      client
        .get(`/posts/space/${spaceId}`, params as any)
        .then((v) => toCursorPage(v)),
    listUserPosts: (userId, params) =>
      client
        .get(`/posts/user/${userId}`, params as any)
        .then((v) => toCursorPage(v)),
    listUserReposts: (userId) =>
      client.get(`/posts/user/${userId}/reposts`).then((v) => {
        // The endpoint wraps the list as { reposts: [...] }.
        const list = (v as { reposts?: unknown })?.reposts ?? v
        return toArray<PostRepost>(list)
      }),
    listSavedPosts: (params) =>
      client.get('/posts/saved', params as any).then((v) => unwrapPostPage(v)),
    listLikedPosts: (params) =>
      client.get('/posts/liked', params as any).then((v) => unwrapPostPage(v)),
    listMutedMembers: () => client.get('/posts/muted').then((v) => toArray(v)),
    muteMember: (userId) => client.post(`/posts/muted/${userId}`),
    unmuteMember: (userId) => client.delete(`/posts/muted/${userId}`),
    getPostThread: (id, params) =>
      client
        .get(`/posts/${id}/thread`, params as any)
        .then((v) => normalizeThread(id, v)),
    hidePost: (id) => client.post(`/posts/${id}/hide`),
    unhidePost: (id) => client.delete(`/posts/${id}/hide`),
    savePost: (id) => client.post(`/posts/${id}/save`),
    unsavePost: (id) => client.delete(`/posts/${id}/save`),
    addReaction: (id, type) => client.post(`/posts/${id}/reactions`, { type }),
    removeReaction: (id, type) =>
      client.delete(`/posts/${id}/reactions/${type}`),
    deleteAnonymousPost: (id) => client.delete(`/posts/${id}/anonymous`),
    reportPost: (id, reason, comment) =>
      client.post(`/posts/${id}/report`, {
        reason,
        ...(comment ? { comment } : {}),
      } satisfies ReportPostInput),
    recordView: (id, input) => client.post(`/posts/${id}/view`, input ?? {}),
    getPostMedia: (id) => client.get(`/posts/${id}/media`),
    repostPost: (id, input) => client.post(`/posts/${id}/repost`, input),
    removeRepost: (repostId) => client.delete(`/posts/reposts/${repostId}`),
    updatePost: (id, input) => client.patch(`/posts/${id}`, input),
    deletePost: (id) => client.delete(`/posts/${id}`),
    approvePost: (id) => client.patch(`/posts/${id}/approve`),
    rejectPost: (id, reason) => client.patch(`/posts/${id}/reject`, { reason }),
    pinPost: (id) => client.patch(`/posts/${id}/pin`),
    unpinPost: (id) => client.patch(`/posts/${id}/unpin`),
    removePost: (id, input) => client.post(`/posts/${id}/remove`, input),
    listPendingSpacePosts: (spaceId, params) =>
      client
        .get(`/posts/space/${spaceId}/pending`, params as any)
        .then((v) => toCursorPage(v)),
    listPostReports: () =>
      client.get('/posts/reports').then((v) => toArray<PostReport>(v)),
    resolvePostReport: (reportId, decision) =>
      client.patch(`/posts/reports/${reportId}`, { decision }),
    unmaskPost: (id, input) => client.patch(`/posts/${id}/unmask`, input),
  }
}

export const postsApi: PostsService = createPostsService()
