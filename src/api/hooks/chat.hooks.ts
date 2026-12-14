import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { chatApi } from '@/api/services/chat.service'
import type {
  AddGroupMembersInput,
  ChatCallsParams,
  CreateGroupChatInput,
  UpdateGroupChatInput,
} from '@/types/chat'

export const chatKeys = {
  all: ['chat'] as const,
  starred: ['chat', 'starred'] as const,
  calls: (params?: ChatCallsParams) => ['chat', 'calls', params ?? {}] as const,
  invite: (channelId: string) => ['chat', 'invite', channelId] as const,
}

export function useStarredChats() {
  return useQuery({
    queryKey: chatKeys.starred,
    queryFn: () => chatApi.listStarred(),
  })
}

export function useCallHistory(params?: ChatCallsParams) {
  return useQuery({
    queryKey: chatKeys.calls(params),
    queryFn: () => chatApi.listCalls(params),
  })
}

/** Gets (and creates if needed) the invite link of a group I created. */
export function useInviteLink(channelId: string, enabled = true) {
  return useQuery({
    queryKey: chatKeys.invite(channelId),
    queryFn: () => chatApi.getInviteLink(channelId),
    enabled: enabled && channelId.length > 0,
  })
}

export function useStartDirectMessage() {
  return useMutation({
    mutationFn: (userId: string) => chatApi.startDirectMessage(userId),
  })
}

export function useCreateGroupChat() {
  return useMutation({
    mutationFn: (input: CreateGroupChatInput) => chatApi.createGroup(input),
  })
}

export function useUpdateGroupChat() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      channelId,
      input,
    }: {
      channelId: string
      input: UpdateGroupChatInput
    }) => chatApi.updateGroup(channelId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: chatKeys.all })
    },
  })
}

export function useSetInviteLinkEnabled() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      channelId,
      enabled,
    }: {
      channelId: string
      enabled: boolean
    }) => chatApi.setInviteLinkEnabled(channelId, enabled),
    onSuccess: (link, { channelId }) => {
      queryClient.setQueryData(chatKeys.invite(channelId), link)
    },
  })
}

export function useResetInviteLink() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (channelId: string) => chatApi.resetInviteLink(channelId),
    onSuccess: (link, channelId) => {
      queryClient.setQueryData(chatKeys.invite(channelId), link)
    },
  })
}

export function useJoinGroupByToken() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (token: string) => chatApi.joinGroupByToken(token),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: chatKeys.all })
    },
  })
}

export function useStarChat() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      channelId,
      starred,
    }: {
      channelId: string
      starred: boolean
    }) => (starred ? chatApi.star(channelId) : chatApi.unstar(channelId)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: chatKeys.starred })
    },
  })
}

export function useAddGroupMembers() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      channelId,
      input,
    }: {
      channelId: string
      input: AddGroupMembersInput
    }) => chatApi.addGroupMembers(channelId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: chatKeys.all })
    },
  })
}

export function useLeaveGroup() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (channelId: string) => chatApi.leaveGroup(channelId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: chatKeys.all })
    },
  })
}

export function useRemoveGroupMember() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      channelId,
      memberId,
    }: {
      channelId: string
      memberId: string
    }) => chatApi.removeGroupMember(channelId, memberId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: chatKeys.all })
    },
  })
}

export function useStartCall() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (channelId: string) => chatApi.startCall(channelId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chat', 'calls'] })
    },
  })
}

export function useEndCall() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (channelId: string) => chatApi.endCall(channelId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chat', 'calls'] })
    },
  })
}

export function useJoinCall() {
  return useMutation({
    mutationFn: (channelId: string) => chatApi.joinCall(channelId),
  })
}
