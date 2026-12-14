import { toArray, toCursorPage } from '@/api/normalize'
import type { ApiClientInterface } from '@/api/client'
import { apiClient } from '@/api/client'
import type { CursorPaginated } from '@/api/services/posts.service'
import type {
  AddGroupMembersInput,
  ChatCallRecord,
  ChatCallSession,
  ChatCallsParams,
  ChatChannelRef,
  ChatConnectToken,
  CreateGroupChatInput,
  InviteLink,
  StarredChat,
  UpdateGroupChatInput,
} from '@/types/chat'

const channel = (channelId: string) => encodeURIComponent(channelId)

export interface ChatService {
  /** Token that connects the Stream chat client for the signed-in member. */
  createToken: () => Promise<ChatConnectToken>
  /** Start (or resume) a direct message. Returns the channel to open. */
  startDirectMessage: (userId: string) => Promise<ChatChannelRef>
  createGroup: (input: CreateGroupChatInput) => Promise<ChatChannelRef>
  updateGroup: (
    channelId: string,
    input: UpdateGroupChatInput,
  ) => Promise<ChatChannelRef | undefined>
  /** Creates the invite link if the group has none yet. */
  getInviteLink: (channelId: string) => Promise<InviteLink>
  setInviteLinkEnabled: (
    channelId: string,
    enabled: boolean,
  ) => Promise<InviteLink>
  resetInviteLink: (channelId: string) => Promise<InviteLink>
  joinGroupByToken: (token: string) => Promise<ChatChannelRef>
  listStarred: () => Promise<StarredChat[]>
  listCalls: (
    params?: ChatCallsParams,
  ) => Promise<CursorPaginated<ChatCallRecord>>
  star: (channelId: string) => Promise<void>
  unstar: (channelId: string) => Promise<void>
  addGroupMembers: (
    channelId: string,
    input: AddGroupMembersInput,
  ) => Promise<void>
  leaveGroup: (channelId: string) => Promise<void>
  removeGroupMember: (channelId: string, memberId: string) => Promise<void>
  startCall: (channelId: string) => Promise<ChatCallSession>
  endCall: (channelId: string) => Promise<void>
  joinCall: (channelId: string) => Promise<ChatCallSession>
}

export function createChatService(
  client: ApiClientInterface = apiClient,
): ChatService {
  return {
    createToken: () => client.post<ChatConnectToken>('/chat/token'),
    startDirectMessage: (userId) =>
      client.post<ChatChannelRef>(`/chat/dm/${encodeURIComponent(userId)}`),
    createGroup: (input) => client.post<ChatChannelRef>('/chat/groups', input),
    updateGroup: (channelId, input) =>
      client.patch<ChatChannelRef | undefined>(
        `/chat/groups/${channel(channelId)}`,
        input,
      ),
    getInviteLink: (channelId) =>
      client.get<InviteLink>(`/chat/groups/${channel(channelId)}/invite`),
    setInviteLinkEnabled: (channelId, enabled) =>
      client.patch<InviteLink>(`/chat/groups/${channel(channelId)}/invite`, {
        enabled,
      }),
    resetInviteLink: (channelId) =>
      client.post<InviteLink>(
        `/chat/groups/${channel(channelId)}/invite/reset`,
      ),
    joinGroupByToken: (token) =>
      client.post<ChatChannelRef>(`/chat/join/${encodeURIComponent(token)}`),
    listStarred: () =>
      client.get('/chat/starred').then((v) => toArray<StarredChat>(v)),
    listCalls: (params) =>
      client
        .get(
          '/chat/calls',
          params as Record<string, string | number> | undefined,
        )
        .then((v) => toCursorPage<ChatCallRecord>(v)),
    star: (channelId) => client.put(`/chat/${channel(channelId)}/star`),
    unstar: (channelId) => client.delete(`/chat/${channel(channelId)}/star`),
    addGroupMembers: (channelId, input) =>
      client.patch(`/chat/groups/${channel(channelId)}/members`, input),
    leaveGroup: (channelId) =>
      client.delete(`/chat/groups/${channel(channelId)}/members/me`),
    removeGroupMember: (channelId, memberId) =>
      client.delete(
        `/chat/groups/${channel(channelId)}/members/${encodeURIComponent(memberId)}`,
      ),
    startCall: (channelId) =>
      client.post<ChatCallSession>(`/chat/${channel(channelId)}/call`),
    endCall: (channelId) => client.delete(`/chat/${channel(channelId)}/call`),
    joinCall: (channelId) =>
      client.post<ChatCallSession>(`/chat/${channel(channelId)}/call/join`),
  }
}

export const chatApi: ChatService = createChatService()
