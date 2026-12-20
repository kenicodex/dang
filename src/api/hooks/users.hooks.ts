import {
  useInfiniteQuery,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import { usersApi } from '@/api/services/users.service'
import type {
  Connection,
  DataExport,
  MemberDirectoryFilters,
  RegisterPushTokenInput,
  ReportProblemInput,
  RespondToConnectionInput,
  UpdateProfileInput,
} from '@/api/services/users.service'
import { authStorage } from '@/services/authStorage'
import { mapAuthApiUser } from '@/services/mapAuthUser'
import { useAuthStore } from '@/store/useAuthStore'
import type { AuthApiUser } from '@/types/auth'
import type { MemberProfile } from '@/types/members'
import type { PaginationParams } from '@/types/common'
import type { NearbyParams } from '@/types/users'

export const usersKeys = {
  me: ['users', 'me'] as const,
  handleAvailability: (handle: string) =>
    ['users', 'handle-availability', handle] as const,
  directory: (filters?: MemberDirectoryFilters & PaginationParams) =>
    ['users', 'directory', filters ?? {}] as const,
  recommendations: ['users', 'recommendations'] as const,
  search: (query: string) => ['users', 'search', query] as const,
  recentSearches: ['users', 'recent-searches'] as const,
  connections: ['users', 'connections'] as const,
  onboarding: ['users', 'me', 'onboarding'] as const,
  blocked: ['users', 'me', 'blocked'] as const,
  profile: (id: string) => ['users', 'profile', id] as const,
  followers: (id: string) => ['users', 'followers', id] as const,
  following: (id: string) => ['users', 'following', id] as const,
  groupsInCommon: (id: string) => ['users', 'groups-in-common', id] as const,
  openSpacesIn: (id: string) => ['users', 'open-spaces-in', id] as const,
  nearby: (params: NearbyParams) => ['users', 'nearby', params] as const,
}

/** Drops fields that are missing or empty, so a partial response cannot blank them. */
function withoutEmpty<T extends object>(value: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(value).filter(([, v]) => v !== undefined && v !== ''),
  ) as Partial<T>
}

function syncUser(apiUser: AuthApiUser | undefined) {
  if (!apiUser) return undefined
  const mapped = mapAuthApiUser(apiUser)
  // Keep what we already know for this user when the response leaves a field empty.
  useAuthStore.setState((prev) => ({
    ...prev,
    user:
      prev.user?.id === mapped.id
        ? { ...prev.user, ...withoutEmpty(mapped) }
        : mapped,
    isAuthenticated: true,
  }))
  return apiUser
}

export function useMe(enabled = true) {
  return useQuery({
    queryKey: usersKeys.me,
    queryFn: async () => {
      const raw = await usersApi.getMe()
      // Temporary: logs the raw /users/me response for debugging.
      console.log('GET /users/me', raw)
      return syncUser(raw)
    },
    enabled,
    // The session restore already loads /users/me on launch; avoid refetching it on every profile visit.
    staleTime: 5 * 60_000,
  })
}

export function useUpdateProfileMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: UpdateProfileInput) => usersApi.updateProfile(input),
    onSuccess: (apiUser, input) => {
      // The save response can be partial. Merge it into the signed-in user instead of replacing it,
      // so missing fields are not wiped, then apply the values that were just saved.
      if (apiUser?.id) {
        const mapped = mapAuthApiUser(apiUser)
        useAuthStore.setState((prev) =>
          prev.user
            ? {
                ...prev,
                user: {
                  ...prev.user,
                  ...withoutEmpty(mapped),
                  displayName: input.displayName || prev.user.displayName,
                  handle: input.handle || prev.user.handle,
                  bio: input.bio ?? prev.user.bio,
                  website: input.websiteUrl ?? prev.user.website,
                  interests: input.interests ?? prev.user.interests,
                },
              }
            : prev,
        )
        queryClient.setQueryData(usersKeys.me, apiUser)
      }
      queryClient.invalidateQueries({ queryKey: usersKeys.me })
    },
  })
}

export function useHandleAvailability(handle: string) {
  const normalized = handle.trim().toLowerCase()
  return useQuery({
    queryKey: usersKeys.handleAvailability(normalized),
    queryFn: () => usersApi.checkHandleAvailability(normalized),
    enabled: normalized.length > 0,
  })
}

export function useRegisterPushTokenMutation() {
  return useMutation({
    mutationFn: (input: RegisterPushTokenInput) =>
      usersApi.registerPushToken(input),
  })
}

export function useMemberDirectory(
  filters?: MemberDirectoryFilters & PaginationParams,
) {
  return useQuery({
    queryKey: usersKeys.directory(filters),
    queryFn: () => usersApi.listDirectory(filters),
  })
}

export function useRecommendations() {
  return useQuery({
    queryKey: usersKeys.recommendations,
    queryFn: () => usersApi.getRecommendations(),
  })
}

export function useMemberSearch(query: string) {
  const trimmed = query.trim()
  return useQuery({
    queryKey: usersKeys.search(trimmed),
    queryFn: () => usersApi.searchMembers(trimmed),
    enabled: trimmed.length > 0,
  })
}

export function useRecentSearches(enabled = true) {
  return useQuery({
    queryKey: usersKeys.recentSearches,
    queryFn: () => usersApi.listRecentSearches(),
    enabled,
  })
}

export function useClearRecentSearchesMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => usersApi.clearRecentSearches(),
    onSuccess: () => {
      queryClient.setQueryData<MemberProfile[]>(usersKeys.recentSearches, [])
    },
  })
}

export function useRemoveRecentSearchMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => usersApi.removeRecentSearch(id),
    onSuccess: (_data, id) => {
      queryClient.setQueryData<MemberProfile[]>(
        usersKeys.recentSearches,
        (prev) => prev?.filter((member) => member.id !== id),
      )
    },
  })
}

export function useSendConnectionRequestMutation() {
  return useMutation({
    mutationFn: (id: string) => usersApi.sendConnectionRequest(id),
  })
}

export function useConnections() {
  return useQuery({
    queryKey: usersKeys.connections,
    queryFn: () => usersApi.listConnections(),
  })
}

export function useRespondToConnectionMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: RespondToConnectionInput) =>
      usersApi.respondToConnection(input),
    onSuccess: (_data, { id, status }) => {
      queryClient.setQueryData<Connection[]>(usersKeys.connections, (prev) =>
        prev?.map((connection) =>
          connection.id === id ? { ...connection, status } : connection,
        ),
      )
    },
  })
}

export function useOnboardingProgress(enabled = true) {
  return useQuery({
    queryKey: usersKeys.onboarding,
    queryFn: () => usersApi.getOnboardingProgress(),
    enabled,
  })
}

export function useAdvanceOnboardingMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => usersApi.advanceOnboarding(),
    onSuccess: (progress) => {
      queryClient.setQueryData(usersKeys.onboarding, progress)
    },
  })
}

export function useBlockedAccounts(enabled = true) {
  return useQuery({
    queryKey: usersKeys.blocked,
    queryFn: () => usersApi.listBlockedAccounts(),
    enabled,
  })
}

export function useReportProblemMutation() {
  return useMutation({
    mutationFn: (input: ReportProblemInput) => usersApi.reportProblem(input),
  })
}

export function useExportMyDataMutation() {
  return useMutation<DataExport, Error, string[] | undefined>({
    mutationFn: (categories) => usersApi.exportMyData(categories),
  })
}

export function useBlockMemberMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => usersApi.blockMember(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: usersKeys.blocked })
    },
  })
}

export function useUnblockMemberMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => usersApi.unblockMember(id),
    onSuccess: (_data, id) => {
      queryClient.setQueryData<MemberProfile[]>(usersKeys.blocked, (prev) =>
        prev?.filter((member) => member.id !== id),
      )
    },
  })
}

const OPEN_SPACES_PAGE_SIZE = 20

/** Spaces a member is in that the signed-in user is not in, page by page. */
export function useOpenSpacesIn(id: string) {
  return useInfiniteQuery({
    queryKey: usersKeys.openSpacesIn(id),
    queryFn: ({ pageParam }) =>
      usersApi.listOpenSpacesIn(id, {
        page: pageParam,
        pageSize: OPEN_SPACES_PAGE_SIZE,
      }),
    initialPageParam: 1,
    getNextPageParam: (last, pages) => {
      if (last.hasMore) return pages.length + 1
      // Without a hasMore flag, a full page means there may be another one.
      return last.items.length === OPEN_SPACES_PAGE_SIZE
        ? pages.length + 1
        : undefined
    },
    enabled: !!id,
  })
}

/** Loads the public profile for each id (e.g. post authors) so feed items can show real names and photos. */
export function useMemberProfilesByIds(ids: string[]) {
  const uniqueIds = Array.from(new Set(ids.filter(Boolean)))
  const results = useQueries({
    queries: uniqueIds.map((id) => ({
      queryKey: usersKeys.profile(id),
      queryFn: () => usersApi.getMemberProfile(id),
      staleTime: 5 * 60 * 1000,
    })),
  })
  const byId = new Map<string, MemberProfile>()
  results.forEach((result, index) => {
    if (result.data) byId.set(uniqueIds[index], result.data)
  })
  return byId
}

export function useNearbyMembers(params: NearbyParams = {}) {
  return useQuery({
    queryKey: usersKeys.nearby(params),
    queryFn: () => usersApi.listNearby(params),
  })
}

export function useMemberProfile(id: string, enabled = true) {
  return useQuery({
    queryKey: usersKeys.profile(id),
    queryFn: () => usersApi.getMemberProfile(id),
    enabled: enabled && !!id,
  })
}

export function useFollowers(id: string) {
  return useQuery({
    queryKey: usersKeys.followers(id),
    queryFn: () => usersApi.listFollowers(id),
    enabled: !!id,
  })
}

export function useFollowing(id: string) {
  return useQuery({
    queryKey: usersKeys.following(id),
    queryFn: () => usersApi.listFollowing(id),
    enabled: !!id,
  })
}

export function useGroupsInCommon(id: string) {
  return useQuery({
    queryKey: usersKeys.groupsInCommon(id),
    queryFn: () => usersApi.listGroupsInCommon(id),
    enabled: !!id,
  })
}

function patchMemberProfile(
  queryClient: ReturnType<typeof useQueryClient>,
  id: string,
  isFollowing: boolean,
) {
  queryClient.setQueryData<MemberProfile>(usersKeys.profile(id), (prev) =>
    prev
      ? {
          ...prev,
          isFollowing,
          isFollowedByMe: isFollowing,
          followerCount:
            prev.followerCount != null
              ? Math.max(prev.followerCount + (isFollowing ? 1 : -1), 0)
              : prev.followerCount,
        }
      : prev,
  )
}

export function useFollowMemberMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => usersApi.followMember(id),
    onSuccess: (_data, id) => {
      patchMemberProfile(queryClient, id, true)
      queryClient.invalidateQueries({ queryKey: usersKeys.followers(id) })
    },
  })
}

export function useUnfollowMemberMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => usersApi.unfollowMember(id),
    onSuccess: (_data, id) => {
      patchMemberProfile(queryClient, id, false)
      queryClient.invalidateQueries({ queryKey: usersKeys.followers(id) })
    },
  })
}

export function useDeleteAccountMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => usersApi.deleteMe(),
    onSuccess: async () => {
      await authStorage.clearSession()
      useAuthStore.setState((prev) => ({
        ...prev,
        user: null,
        isAuthenticated: false,
        accessToken: null,
        subscriptionTier: null,
      }))
      queryClient.removeQueries({ queryKey: usersKeys.me })
    },
  })
}
