import { toArray, toObject, toPage } from '@/api/normalize'
import type { ApiClientInterface } from '@/api/client'
import { apiClient } from '@/api/client'
import type { CursorPaginated } from '@/api/services/posts.service'
import type { Auditable, Paginated, PaginationParams } from '@/types/common'
import type { Channel } from '@/types/community'
import type { MemberProfile } from '@/types/members'

// Request enums come from the spec's DTOs and query parameters.
export type SpaceType = 'CHANNEL' | 'CIRCLE'
export type SpaceMinTier = 'FREE' | 'BABY' | 'BOSS' | 'LEADER' | 'INNER_CIRCLE'
export type SpaceMemberRole = 'MEMBER' | 'MODERATOR' | 'LEADER'
export type AssignableSpaceRole = 'MEMBER' | 'MODERATOR'
export type SpaceListTab = 'discover' | 'mine'
export type SpaceMeetingTab = 'upcoming' | 'past'

/**
 * The real `/spaces` API's `guidelines` is a single freeform string, unlike the
 * `Channel.guidelines: string[]` it otherwise mirrors.
 */
/** The signed-in member's own membership, as the space detail returns it. */
export interface SpaceMembership {
  role?: string
  status?: string
  joinedAt?: string
  guidelinesAcceptedAt?: string | null
  mutedUntil?: string | null
}

/** A moderator as the space detail payload lists them. */
export interface SpaceModeratorSummary {
  userId: string
  displayName: string
  handle?: string | null
  avatarUrl?: string | null
}

/**
 * Space detail payload, checked against a live response. `myRole` is null even for
 * the creator, so moderation is read from `createdById` and `moderators` too.
 */
export interface Space extends Omit<Channel, 'guidelines'> {
  type: SpaceType | string
  minTier?: string
  guidelines?: string
  isMember?: boolean
  membership?: SpaceMembership | null
  myRole?: string | null
  createdById?: string
  moderators?: SpaceModeratorSummary[]
  moderatorCount?: number
  activeMemberCount?: number
  number?: number
}

export interface CreateSpaceInput {
  name: string
  description?: string
  category?: string
  guidelines?: string
  type: SpaceType
  minTier?: SpaceMinTier
  isPrivate?: boolean
}

export type UpdateSpaceInput = Partial<Omit<CreateSpaceInput, 'type'>>

export interface SpaceListParams extends PaginationParams {
  category?: string
  q?: string
  tab?: SpaceListTab
  type?: SpaceType
  sort?: 'popular'
}

export interface SpaceMembersParams {
  cursor?: string
  limit?: number
  role?: 'MEMBER' | 'MODERATOR'
  q?: string
}

/**
 * The list endpoint returns members in two shapes: the documented one
 * (memberId + nested profile) and a flat one (userId + displayName/handle/avatarUrl).
 * Read through `spaceMemberKey` and the optional fields, never assume one.
 */
export interface SpaceMemberUser {
  id?: string
  /** Current shape: profile fields nested under the user. */
  profile?: Pick<
    MemberProfile,
    'id' | 'displayName' | 'handle' | 'avatarUrl'
  > | null
  displayName?: string
  handle?: string
  avatarUrl?: string | null
}

export interface SpaceMember extends Partial<Auditable> {
  /** Membership row id (the members endpoint's `id`). */
  id?: string
  spaceId?: string
  memberId?: string
  userId?: string
  role?: SpaceMemberRole
  profile?: Pick<MemberProfile, 'id' | 'displayName' | 'handle' | 'avatarUrl'>
  /** Current shape: the member's user record. */
  user?: SpaceMemberUser | null
  displayName?: string
  handle?: string
  avatarUrl?: string | null
  joinedAt?: string
}

/** Stable identity for a member row, whichever shape the API returned. */
export function spaceMemberKey(member: SpaceMember): string {
  return (
    member.memberId ?? member.id ?? member.userId ?? member.profile?.id ?? ''
  )
}

/** The member's user id, whichever shape the API returned. */
export function spaceMemberUserId(member: SpaceMember): string | undefined {
  return (
    member.userId ?? member.user?.id ?? member.profile?.id ?? member.memberId
  )
}

/** Display fields for a member row, whichever shape the API returned. */
export function spaceMemberView(member: SpaceMember) {
  const user = member.user ?? undefined
  const profile = member.profile ?? user?.profile ?? undefined
  return {
    displayName:
      profile?.displayName ??
      user?.displayName ??
      member.displayName ??
      'Member',
    handle: profile?.handle ?? user?.handle ?? member.handle,
    avatarUrl:
      profile?.avatarUrl ?? user?.avatarUrl ?? member.avatarUrl ?? undefined,
  }
}

export interface ApplyToJoinInput {
  acceptGuidelines?: boolean
}

export interface InviteToSpaceInput {
  userId?: string
  email?: string
}

export type SpaceApplicationStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

export interface SpaceApplication extends Auditable {
  spaceId: string
  memberId: string
  profile?: Pick<MemberProfile, 'id' | 'displayName' | 'handle' | 'avatarUrl'>
  status: SpaceApplicationStatus
  appliedAt: string
}

export interface StartLiveRoomInput {
  title: string
  description?: string
  startsAt?: string
  durationMinutes?: number
  timezone?: string
  recordSession?: boolean
  speakerIds?: string[]
  notifyMembers?: boolean
}

/** Shape not published in the spec. Fields are a guess from the endpoint descriptions. */
export interface SpaceMeeting {
  id: string
  title?: string
  startsAt?: string
  status?: string
  [key: string]: unknown
}

/** Daily room for a live room, from POST /spaces/:id/meetings/:eventId/join. */
export interface LiveRoomSession {
  roomUrl: string
  token: string
  isHost: boolean
}

export interface RaisedHand {
  memberId: string
  raisedAt?: string
  [key: string]: unknown
}

/** Response shapes for these are not published. Fields are guesses. */
export interface SpaceStanding {
  strikes?: number
  maxStrikes?: number
  resetsAt?: string
  muted?: boolean
  [key: string]: unknown
}

export interface SpaceRules {
  guidelines?: string
  rules?: string[]
  postingRules?: unknown
  [key: string]: unknown
}

export interface SpacesService {
  createSpace: (input: CreateSpaceInput) => Promise<Space>
  listSpaces: (params?: SpaceListParams) => Promise<Paginated<Space>>
  updateSpace: (id: string, input: UpdateSpaceInput) => Promise<Space>
  getSpace: (id: string) => Promise<Space | undefined>
  markSpaceRead: (id: string) => Promise<void>
  joinSpace: (id: string, input?: ApplyToJoinInput) => Promise<void>
  leaveSpace: (id: string) => Promise<void>
  listSpaceMembers: (
    id: string,
    params?: SpaceMembersParams,
  ) => Promise<CursorPaginated<SpaceMember>>
  inviteToSpace: (id: string, input: InviteToSpaceInput) => Promise<void>
  applyToSpace: (id: string, input?: ApplyToJoinInput) => Promise<void>
  listSpaceApplications: (id: string) => Promise<SpaceApplication[]>
  approveSpaceApplication: (id: string, memberId: string) => Promise<void>
  rejectSpaceApplication: (id: string, memberId: string) => Promise<void>
  assignSpaceMemberRole: (
    id: string,
    memberId: string,
    role: AssignableSpaceRole,
  ) => Promise<void>
  // Meetings and live rooms
  listSpaceMeetings: (
    id: string,
    tab?: SpaceMeetingTab,
  ) => Promise<SpaceMeeting[]>
  startLiveRoom: (
    id: string,
    input: StartLiveRoomInput,
  ) => Promise<SpaceMeeting>
  endLiveRoom: (id: string, eventId: string) => Promise<void>
  cancelLiveRoom: (
    id: string,
    eventId: string,
    reason?: string,
  ) => Promise<void>
  raiseHand: (id: string, eventId: string) => Promise<void>
  lowerHand: (id: string, eventId: string) => Promise<void>
  listRaisedHands: (id: string, eventId: string) => Promise<RaisedHand[]>
  inviteSpeaker: (id: string, eventId: string, userId: string) => Promise<void>
  moveSpeakerToListener: (
    id: string,
    eventId: string,
    userId: string,
  ) => Promise<void>
  getMeetingRecording: (
    id: string,
    eventId: string,
  ) => Promise<{ url?: string; [key: string]: unknown }>
  remindMe: (id: string, eventId: string) => Promise<void>
  cancelRemindMe: (id: string, eventId: string) => Promise<void>
  joinMeeting: (id: string, eventId: string) => Promise<LiveRoomSession>
  // Circle rules and standing
  getSpaceRules: (id: string) => Promise<SpaceRules>
  getMyStanding: (id: string) => Promise<SpaceStanding>
  acceptGuidelines: (id: string) => Promise<void>
}

export function createSpacesService(
  client: ApiClientInterface = apiClient,
): SpacesService {
  const meeting = (id: string, eventId: string) =>
    `/spaces/${id}/live-rooms/${eventId}`
  return {
    createSpace: (input) => client.post('/spaces', input),
    listSpaces: (params) =>
      client.get('/spaces', params as any).then((v) => toPage<Space>(v)),
    updateSpace: (id, input) => client.patch(`/spaces/${id}`, input),
    getSpace: (id) =>
      client.get(`/spaces/${id}`).then((v) => toObject<Space>(v)),
    markSpaceRead: (id) => client.post(`/spaces/${id}/read`),
    joinSpace: (id, input) => client.post(`/spaces/${id}/join`, input ?? {}),
    leaveSpace: (id) => client.delete(`/spaces/${id}/members/me`),
    listSpaceMembers: (id, params) =>
      client
        .get(`/spaces/${id}/members`, params as any)
        .then((v) => toPage<SpaceMember>(v) as CursorPaginated<SpaceMember>),
    inviteToSpace: (id, input) => client.post(`/spaces/${id}/invite`, input),
    applyToSpace: (id, input) =>
      client.post(`/spaces/${id}/apply`, input ?? {}),
    listSpaceApplications: (id) =>
      client.get(`/spaces/${id}/applications`).then((v) => toArray(v)),
    approveSpaceApplication: (id, memberId) =>
      client.patch(`/spaces/${id}/applications/${memberId}/approve`),
    rejectSpaceApplication: (id, memberId) =>
      client.patch(`/spaces/${id}/applications/${memberId}/reject`),
    assignSpaceMemberRole: (id, memberId, role) =>
      client.patch(`/spaces/${id}/members/${memberId}/role`, { role }),
    listSpaceMeetings: (id, tab) =>
      client
        .get(`/spaces/${id}/meetings`, tab ? { tab } : undefined)
        .then((v) => toArray<SpaceMeeting>(v)),
    startLiveRoom: (id, input) =>
      client.post(`/spaces/${id}/live-rooms`, input),
    endLiveRoom: (id, eventId) => client.post(`${meeting(id, eventId)}/end`),
    cancelLiveRoom: (id, eventId, reason) =>
      client.post(`${meeting(id, eventId)}/cancel`, reason ? { reason } : {}),
    raiseHand: (id, eventId) => client.post(`${meeting(id, eventId)}/hand`),
    lowerHand: (id, eventId) => client.delete(`${meeting(id, eventId)}/hand`),
    listRaisedHands: (id, eventId) =>
      client
        .get(`${meeting(id, eventId)}/hands`)
        .then((v) => toArray<RaisedHand>(v)),
    inviteSpeaker: (id, eventId, userId) =>
      client.post(`${meeting(id, eventId)}/speakers/${userId}`),
    moveSpeakerToListener: (id, eventId, userId) =>
      client.delete(`${meeting(id, eventId)}/speakers/${userId}`),
    getMeetingRecording: (id, eventId) =>
      client.get(`/spaces/${id}/meetings/${eventId}/recording`),
    remindMe: (id, eventId) =>
      client.post(`/spaces/${id}/meetings/${eventId}/remind`),
    cancelRemindMe: (id, eventId) =>
      client.delete(`/spaces/${id}/meetings/${eventId}/remind`),
    joinMeeting: (id, eventId) =>
      client.post<LiveRoomSession>(`/spaces/${id}/meetings/${eventId}/join`),
    getSpaceRules: (id) => client.get(`/spaces/${id}/rules`),
    getMyStanding: (id) => client.get(`/spaces/${id}/standing`),
    acceptGuidelines: (id) => client.post(`/spaces/${id}/guidelines/accept`),
  }
}

export const spacesApi: SpacesService = createSpacesService()
