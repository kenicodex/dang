import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import { postsApi } from '@/api/services/posts.service'
import type {
  CreatePostInput,
  FeedParams,
  RemoveSpacePostInput,
  PostModerationStatus,
  PostThread,
  ReactionType,
  RepostInput,
  SearchPostsParams,
  SpacePostsParams,
  UnmaskPostInput,
  UpdatePostInput,
  UserPostsParams,
} from '@/api/services/posts.service'

export const postsKeys = {
  all: ['posts'] as const,
  mine: (status?: PostModerationStatus) =>
    [...postsKeys.all, 'mine', status ?? 'all'] as const,
  search: (params?: SearchPostsParams) =>
    [...postsKeys.all, 'search', params ?? {}] as const,
  feed: (params?: FeedParams) =>
    [...postsKeys.all, 'feed', params ?? {}] as const,
  space: (spaceId: string, params?: FeedParams) =>
    [...postsKeys.all, 'space', spaceId, params ?? {}] as const,
  user: (userId: string, params?: UserPostsParams) =>
    [...postsKeys.all, 'user', userId, params ?? {}] as const,
  userReposts: (userId: string) =>
    [...postsKeys.all, 'user', userId, 'reposts'] as const,
  thread: (id: string) => [...postsKeys.all, 'thread', id] as const,
  saved: ['posts', 'saved'] as const,
  liked: ['posts', 'liked'] as const,
}

export function useLikedPosts() {
  return useQuery({
    queryKey: postsKeys.liked,
    queryFn: () => postsApi.listLikedPosts({ limit: 50 }),
  })
}

export function useSavedPosts() {
  return useQuery({
    queryKey: postsKeys.saved,
    queryFn: () => postsApi.listSavedPosts({ limit: 50 }),
  })
}

export function useMyPosts(status?: PostModerationStatus) {
  return useQuery({
    queryKey: postsKeys.mine(status),
    queryFn: () => postsApi.listMyPosts(status),
  })
}

export function usePostSearch(params: SearchPostsParams) {
  const hasCriteria = !!(
    params.q ||
    params.spaceId ||
    params.dateFrom ||
    params.dateTo
  )
  return useQuery({
    queryKey: postsKeys.search(params),
    queryFn: () => postsApi.searchPosts(params),
    enabled: hasCriteria,
    placeholderData: keepPreviousData,
  })
}

/**
 * Paginated feed. Pages are merged into one `{ items, nextCursor, hasMore }` object via `select`,
 * so existing callers keep reading `data.items`. Use `fetchNextPage` / `hasNextPage` for infinite scroll.
 */
export function useFeed(params?: FeedParams) {
  return useInfiniteQuery({
    queryKey: postsKeys.feed(params),
    queryFn: ({ pageParam }) =>
      postsApi.getFeed({ ...params, cursor: pageParam }),
    initialPageParam: params?.cursor,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.nextCursor : undefined,
    select: (data) => {
      const last = data.pages[data.pages.length - 1]
      return {
        // Pages may not carry an items array; keep only real post objects.
        items: data.pages.flatMap((page) =>
          Array.isArray(page?.items) ? page.items.filter((post) => !!post) : [],
        ),
        nextCursor: last?.nextCursor,
        hasMore: last?.hasMore,
      }
    },
    placeholderData: keepPreviousData,
  })
}

export function useSpacePosts(spaceId: string, params?: SpacePostsParams) {
  return useQuery({
    queryKey: postsKeys.space(spaceId, params),
    queryFn: () => postsApi.listSpacePosts(spaceId, params),
    enabled: !!spaceId,
    placeholderData: keepPreviousData,
  })
}

export function useUserPosts(userId: string, params?: UserPostsParams) {
  return useQuery({
    queryKey: postsKeys.user(userId, params),
    queryFn: () => postsApi.listUserPosts(userId, params),
    enabled: !!userId,
  })
}

export function useUserReposts(userId: string) {
  return useQuery({
    queryKey: postsKeys.userReposts(userId),
    queryFn: () => postsApi.listUserReposts(userId),
    enabled: !!userId,
  })
}

export function usePostThread(id: string) {
  return useQuery({
    queryKey: postsKeys.thread(id),
    queryFn: () => postsApi.getPostThread(id),
    enabled: !!id,
  })
}

export function useCreatePostMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreatePostInput) => postsApi.createPost(input),
    // Use the input's spaceId: the response shape isn't guaranteed to include it.
    // refetchType 'all' also refreshes lists kept mounted under the create screen.
    onSuccess: (_post, input) => {
      const refetchType = 'all' as const
      queryClient.invalidateQueries({
        queryKey: [...postsKeys.all, 'mine'],
        refetchType,
      })
      queryClient.invalidateQueries({
        queryKey: [...postsKeys.all, 'space', input.spaceId],
        refetchType,
      })
      queryClient.invalidateQueries({
        queryKey: [...postsKeys.all, 'feed'],
        refetchType,
      })
      // Replies live inside thread caches, so a new reply must refresh every open thread.
      queryClient.invalidateQueries({
        queryKey: [...postsKeys.all, 'thread'],
        refetchType,
      })
    },
  })
}

/**
 * Reaction/report/repost responses aren't documented, so success handlers fall back to
 * a broad invalidation of every posts query rather than guessing at specific fields to patch.
 */
export function useAddReactionMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, type }: { id: string; type: ReactionType }) =>
      postsApi.addReaction(id, type),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: postsKeys.all })
    },
  })
}

export function useRemoveReactionMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, type }: { id: string; type: ReactionType }) =>
      postsApi.removeReaction(id, type),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: postsKeys.all })
    },
  })
}

export function useDeleteAnonymousPostMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    // Queued: post actions run one after another, in the order they were chosen.
    scope: { id: 'post-actions' },
    mutationFn: (id: string) => postsApi.deleteAnonymousPost(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: postsKeys.all })
    },
  })
}

export function useReportPostMutation() {
  return useMutation({
    // Queued: post actions run one after another, in the order they were chosen.
    scope: { id: 'post-actions' },
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      postsApi.reportPost(id, reason),
  })
}

export function useRepostMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    // Queued: post actions run one after another, in the order they were chosen.
    scope: { id: 'post-actions' },
    mutationFn: ({ id, input }: { id: string; input?: RepostInput }) =>
      postsApi.repostPost(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: postsKeys.all })
    },
  })
}

export function useRemoveRepostMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (repostId: string) => postsApi.removeRepost(repostId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: postsKeys.all })
    },
  })
}

export function useUpdatePostMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdatePostInput }) =>
      postsApi.updatePost(id, input),
    onSuccess: (post, { id }) => {
      queryClient.setQueryData<PostThread>(postsKeys.thread(id), (prev) =>
        prev ? { ...prev, post } : prev,
      )
      queryClient.invalidateQueries({ queryKey: [...postsKeys.all, 'mine'] })
      queryClient.invalidateQueries({
        queryKey: [...postsKeys.all, 'space', post.spaceId],
      })
    },
  })
}

export function useDeletePostMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    // Queued: post actions run one after another, in the order they were chosen.
    scope: { id: 'post-actions' },
    mutationFn: (id: string) => postsApi.deletePost(id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: postsKeys.thread(id) })
      queryClient.invalidateQueries({ queryKey: postsKeys.all })
    },
  })
}

export function useApprovePostMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    // Queued: post actions run one after another, in the order they were chosen.
    scope: { id: 'post-actions' },
    mutationFn: (id: string) => postsApi.approvePost(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: postsKeys.all })
    },
  })
}

export function useRejectPostMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    // Queued: post actions run one after another, in the order they were chosen.
    scope: { id: 'post-actions' },
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      postsApi.rejectPost(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: postsKeys.all })
    },
  })
}

export function usePinPostMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    // Queued: post actions run one after another, in the order they were chosen.
    scope: { id: 'post-actions' },
    mutationFn: (id: string) => postsApi.pinPost(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: postsKeys.all })
    },
  })
}

export function useUnpinPostMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    // Queued: post actions run one after another, in the order they were chosen.
    scope: { id: 'post-actions' },
    mutationFn: (id: string) => postsApi.unpinPost(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: postsKeys.all })
    },
  })
}

export function useUnmaskPostMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UnmaskPostInput }) =>
      postsApi.unmaskPost(id, input),
    onSuccess: (post, { id }) => {
      queryClient.setQueryData<PostThread>(postsKeys.thread(id), (prev) =>
        prev ? { ...prev, post } : prev,
      )
    },
  })
}

export function useSavePostMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    // Queued: post actions run one after another, in the order they were chosen.
    scope: { id: 'post-actions' },
    mutationFn: ({ id, saved }: { id: string; saved: boolean }) =>
      saved ? postsApi.savePost(id) : postsApi.unsavePost(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: postsKeys.all })
    },
  })
}

/** Hide/unhide, mute/unmute, view tracking and moderation: all change what the feeds show. */
function invalidateFeeds(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: postsKeys.all })
}

export function useHidePostMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    // Queued: post actions run one after another, in the order they were chosen.
    scope: { id: 'post-actions' },
    mutationFn: ({ id, hidden }: { id: string; hidden: boolean }) =>
      hidden ? postsApi.hidePost(id) : postsApi.unhidePost(id),
    onSuccess: () => invalidateFeeds(queryClient),
  })
}

export function useMutedMembers() {
  return useQuery({
    queryKey: [...postsKeys.all, 'muted'],
    queryFn: () => postsApi.listMutedMembers(),
  })
}

export function useMuteMemberMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    // Queued: post actions run one after another, in the order they were chosen.
    scope: { id: 'post-actions' },
    mutationFn: ({ userId, muted }: { userId: string; muted: boolean }) =>
      muted ? postsApi.muteMember(userId) : postsApi.unmuteMember(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...postsKeys.all, 'muted'] })
      invalidateFeeds(queryClient)
    },
  })
}

export function useRecordPostViewMutation() {
  return useMutation({
    mutationFn: ({
      id,
      progressPercent,
    }: {
      id: string
      progressPercent?: number
    }) =>
      postsApi.recordView(
        id,
        progressPercent === undefined ? undefined : { progressPercent },
      ),
  })
}

export function useRemoveSpacePostMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    // Queued: post actions run one after another, in the order they were chosen.
    scope: { id: 'post-actions' },
    mutationFn: ({ id, input }: { id: string; input: RemoveSpacePostInput }) =>
      postsApi.removePost(id, input),
    onSuccess: () => invalidateFeeds(queryClient),
  })
}

export function usePendingSpacePosts(spaceId: string) {
  return useInfiniteQuery({
    queryKey: [...postsKeys.all, 'pending', spaceId],
    queryFn: ({ pageParam }) =>
      postsApi.listPendingSpacePosts(spaceId, {
        cursor: pageParam as string | undefined,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor,
    enabled: spaceId.length > 0,
  })
}

export function usePostReports() {
  return useQuery({
    queryKey: [...postsKeys.all, 'reports'],
    queryFn: () => postsApi.listPostReports(),
  })
}

export function useResolvePostReportMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      reportId,
      decision,
    }: {
      reportId: string
      decision: 'upheld' | 'dismissed'
    }) => postsApi.resolvePostReport(reportId, decision),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...postsKeys.all, 'reports'] })
    },
  })
}
