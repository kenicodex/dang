import {
  useInfiniteQuery,
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import { spacesApi } from '@/api/services/spaces.service'
import type {
  CreateSpaceInput,
  InviteToSpaceInput,
  Space,
  SpaceApplication,
  AssignableSpaceRole,
  SpaceListParams,
  SpaceMeeting,
  SpaceMeetingTab,
  SpaceMember,
  SpaceRules,
  SpaceStanding,
  StartLiveRoomInput,
  UpdateSpaceInput,
} from '@/api/services/spaces.service'
import { postsKeys } from '@/api/hooks/posts.hooks'
import { useCommunityStore } from '@/store/useCommunityStore'

export const spacesKeys = {
  all: ['spaces'] as const,
  list: (params?: SpaceListParams) =>
    [...spacesKeys.all, 'list', params ?? {}] as const,
  detail: (id: string) => [...spacesKeys.all, 'detail', id] as const,
  members: (id: string) => [...spacesKeys.all, 'members', id] as const,
  applications: (id: string) =>
    [...spacesKeys.all, 'applications', id] as const,
  meetings: (id: string, tab?: SpaceMeetingTab) =>
    [...spacesKeys.all, 'meetings', id, tab ?? 'all'] as const,
  hands: (id: string, eventId: string) =>
    [...spacesKeys.all, 'hands', id, eventId] as const,
  rules: (id: string) => [...spacesKeys.all, 'rules', id] as const,
  standing: (id: string) => [...spacesKeys.all, 'standing', id] as const,
}

function patchSpaceMemberCount(
  queryClient: ReturnType<typeof useQueryClient>,
  id: string,
  delta: number,
) {
  queryClient.setQueryData<Space>(spacesKeys.detail(id), (prev) =>
    prev
      ? {
          ...prev,
          memberCount:
            prev.memberCount != null
              ? Math.max(prev.memberCount + delta, 0)
              : prev.memberCount,
        }
      : prev,
  )
}

/** Spaces documents only `limit` (no cursor or offset), so each next page asks for more items. */
const SPACES_PAGE_SIZE = 20

export function useInfiniteSpaces(params?: Omit<SpaceListParams, 'limit'>) {
  return useInfiniteQuery({
    queryKey: [...spacesKeys.all, 'infinite', params ?? {}] as const,
    queryFn: ({ pageParam }) =>
      spacesApi.listSpaces({ ...params, limit: pageParam }),
    initialPageParam: SPACES_PAGE_SIZE,
    getNextPageParam: (lastPage, _all, lastLimit) =>
      lastPage.items.length >= lastLimit
        ? lastLimit + SPACES_PAGE_SIZE
        : undefined,
    // Each response already holds every item up to its limit, so show the latest one.
    select: (data) => data.pages[data.pages.length - 1],
    placeholderData: keepPreviousData,
  })
}

export function useSpaces(params?: SpaceListParams) {
  return useQuery({
    queryKey: spacesKeys.list(params),
    queryFn: () => spacesApi.listSpaces(params),
    placeholderData: keepPreviousData,
  })
}

export function useSpace(id: string) {
  return useQuery({
    queryKey: spacesKeys.detail(id),
    queryFn: () => spacesApi.getSpace(id),
    enabled: !!id,
  })
}

export function useCreateSpaceMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateSpaceInput) => spacesApi.createSpace(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: spacesKeys.all })
    },
  })
}

export function useUpdateSpaceMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateSpaceInput }) =>
      spacesApi.updateSpace(id, input),
    onSuccess: (space: Space, { id }) => {
      queryClient.setQueryData(spacesKeys.detail(id), space)
      queryClient.invalidateQueries({ queryKey: spacesKeys.list() })
    },
  })
}

/** Upper bound on pages fetched for one space's member list. */
const MAX_MEMBER_PAGES = 20

export function useSpaceMembers(id: string) {
  return useQuery({
    queryKey: spacesKeys.members(id),
    queryFn: async () => {
      // Walk every cursor page so large spaces show all members, not just the first 20.
      const all: SpaceMember[] = []
      let cursor: string | undefined
      for (let page = 0; page < MAX_MEMBER_PAGES; page++) {
        const result = await spacesApi.listSpaceMembers(id, {
          limit: 100,
          cursor,
        })
        all.push(...result.items)
        if (!result.hasMore || !result.nextCursor) break
        cursor = result.nextCursor
      }
      return all
    },
    enabled: !!id,
  })
}

export function useJoinSpaceMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      acceptGuidelines,
    }: {
      id: string
      acceptGuidelines: boolean
    }) => spacesApi.joinSpace(id, { acceptGuidelines }),
    onSuccess: (_data, { id }) => {
      patchSpaceMemberCount(queryClient, id, 1)
      queryClient.invalidateQueries({ queryKey: spacesKeys.members(id) })
      useCommunityStore.getState().joinSpace(id)
    },
  })
}

export function useLeaveSpaceMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => spacesApi.leaveSpace(id),
    onSuccess: (_data, id) => {
      patchSpaceMemberCount(queryClient, id, -1)
      queryClient.invalidateQueries({ queryKey: spacesKeys.members(id) })
      useCommunityStore.getState().leaveSpace(id)
    },
  })
}

export function useInviteToSpaceMutation() {
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: InviteToSpaceInput }) =>
      spacesApi.inviteToSpace(id, input),
  })
}

export function useApplyToSpaceMutation() {
  return useMutation({
    mutationFn: ({
      id,
      acceptGuidelines,
    }: {
      id: string
      acceptGuidelines: boolean
    }) => spacesApi.applyToSpace(id, { acceptGuidelines }),
  })
}

export function useSpaceApplications(id: string) {
  return useQuery({
    queryKey: spacesKeys.applications(id),
    queryFn: () => spacesApi.listSpaceApplications(id),
    enabled: !!id,
  })
}

export function useApproveSpaceApplicationMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, memberId }: { id: string; memberId: string }) =>
      spacesApi.approveSpaceApplication(id, memberId),
    onSuccess: (_data, { id, memberId }) => {
      queryClient.setQueryData<SpaceApplication[]>(
        spacesKeys.applications(id),
        (prev) =>
          prev?.filter((application) => application.memberId !== memberId),
      )
      queryClient.invalidateQueries({ queryKey: spacesKeys.members(id) })
    },
  })
}

export function useRejectSpaceApplicationMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, memberId }: { id: string; memberId: string }) =>
      spacesApi.rejectSpaceApplication(id, memberId),
    onSuccess: (_data, { id, memberId }) => {
      queryClient.setQueryData<SpaceApplication[]>(
        spacesKeys.applications(id),
        (prev) =>
          prev?.filter((application) => application.memberId !== memberId),
      )
    },
  })
}

export function useAssignSpaceMemberRoleMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      memberId,
      role,
    }: {
      id: string
      memberId: string
      role: AssignableSpaceRole
    }) => spacesApi.assignSpaceMemberRole(id, memberId, role),
    onSuccess: (_data, { id, memberId, role }) => {
      queryClient.setQueryData<SpaceMember[]>(spacesKeys.members(id), (prev) =>
        prev?.map((member) =>
          member.memberId === memberId ? { ...member, role } : member,
        ),
      )
    },
  })
}

/* ---------- Live rooms and circle meetings ---------- */

export function useSpaceMeetings(id: string, tab?: SpaceMeetingTab) {
  return useQuery({
    queryKey: spacesKeys.meetings(id, tab),
    queryFn: () => spacesApi.listSpaceMeetings(id, tab),
    enabled: !!id,
  })
}

export function useRaisedHands(id: string, eventId: string, enabled = true) {
  return useQuery({
    queryKey: spacesKeys.hands(id, eventId),
    queryFn: () => spacesApi.listRaisedHands(id, eventId),
    enabled: enabled && !!id && !!eventId,
    // No live push for hands, so hosts and moderators poll while they can see the list.
    refetchInterval: enabled ? 10000 : false,
  })
}

/** Invalidates every meeting list for a space after a change to a live room or meeting. */
function invalidateMeetings(
  queryClient: ReturnType<typeof useQueryClient>,
  id: string,
) {
  queryClient.invalidateQueries({
    queryKey: [...spacesKeys.all, 'meetings', id],
  })
}

export function useStartLiveRoomMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: StartLiveRoomInput }) =>
      spacesApi.startLiveRoom(id, input),
    onSuccess: (_data, { id }) => invalidateMeetings(queryClient, id),
  })
}

export function useEndLiveRoomMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, eventId }: { id: string; eventId: string }) =>
      spacesApi.endLiveRoom(id, eventId),
    onSuccess: (_data, { id }) => invalidateMeetings(queryClient, id),
  })
}

export function useCancelLiveRoomMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      eventId,
      reason,
    }: {
      id: string
      eventId: string
      reason?: string
    }) => spacesApi.cancelLiveRoom(id, eventId, reason),
    onSuccess: (_data, { id }) => invalidateMeetings(queryClient, id),
  })
}

export function useRaiseHandMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, eventId }: { id: string; eventId: string }) =>
      spacesApi.raiseHand(id, eventId),
    onSuccess: (_data, { id, eventId }) =>
      queryClient.invalidateQueries({
        queryKey: spacesKeys.hands(id, eventId),
      }),
  })
}

export function useLowerHandMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, eventId }: { id: string; eventId: string }) =>
      spacesApi.lowerHand(id, eventId),
    onSuccess: (_data, { id, eventId }) =>
      queryClient.invalidateQueries({
        queryKey: spacesKeys.hands(id, eventId),
      }),
  })
}

export function useInviteSpeakerMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      eventId,
      userId,
    }: {
      id: string
      eventId: string
      userId: string
    }) => spacesApi.inviteSpeaker(id, eventId, userId),
    onSuccess: (_data, { id, eventId }) =>
      queryClient.invalidateQueries({
        queryKey: spacesKeys.hands(id, eventId),
      }),
  })
}

export function useMoveSpeakerToListenerMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      eventId,
      userId,
    }: {
      id: string
      eventId: string
      userId: string
    }) => spacesApi.moveSpeakerToListener(id, eventId, userId),
    onSuccess: (_data, { id, eventId }) =>
      queryClient.invalidateQueries({
        queryKey: spacesKeys.hands(id, eventId),
      }),
  })
}

export function useMeetingRecordingMutation() {
  return useMutation({
    mutationFn: ({ id, eventId }: { id: string; eventId: string }) =>
      spacesApi.getMeetingRecording(id, eventId),
  })
}

/** Turns "Remind me" on or off for a circle meeting. */
export function useRemindMeMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      eventId,
      remind,
    }: {
      id: string
      eventId: string
      remind: boolean
    }) =>
      remind
        ? spacesApi.remindMe(id, eventId)
        : spacesApi.cancelRemindMe(id, eventId),
    onSuccess: (_data, { id }) => invalidateMeetings(queryClient, id),
  })
}

export function useJoinMeetingMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, eventId }: { id: string; eventId: string }) =>
      spacesApi.joinMeeting(id, eventId),
    onSuccess: (_data, { id }) => {
      queryClient.invalidateQueries({ queryKey: spacesKeys.meetings(id) })
      queryClient.invalidateQueries({ queryKey: postsKeys.space(id) })
    },
  })
}

/* ---------- Circle rules, standing and guidelines ---------- */

export function useSpaceRules(id: string) {
  return useQuery({
    queryKey: spacesKeys.rules(id),
    queryFn: () => spacesApi.getSpaceRules(id),
    enabled: !!id,
  })
}

export function useMyStanding(id: string) {
  return useQuery({
    queryKey: spacesKeys.standing(id),
    queryFn: () => spacesApi.getMyStanding(id),
    enabled: !!id,
  })
}

export function useAcceptGuidelinesMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => spacesApi.acceptGuidelines(id),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: spacesKeys.rules(id) })
      queryClient.invalidateQueries({ queryKey: spacesKeys.detail(id) })
    },
  })
}

/* ---------- Read state ---------- */

export function useMarkSpaceReadMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => spacesApi.markSpaceRead(id),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: spacesKeys.detail(id) })
      queryClient.invalidateQueries({ queryKey: spacesKeys.list() })
    },
  })
}
