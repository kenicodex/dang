import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { communityApi } from '@/api/services/community.service'
import type { PaginationParams } from '@/types/common'

export const communityKeys = {
  all: ['community'] as const,
  channels: (params?: PaginationParams) =>
    [...communityKeys.all, 'channels', params ?? {}] as const,
  threads: (channelId: string, params?: PaginationParams) =>
    [...communityKeys.all, 'threads', channelId, params ?? {}] as const,
  thread: (threadId: string) =>
    [...communityKeys.all, 'thread', threadId] as const,
}

export function useChannels(params?: PaginationParams) {
  return useQuery({
    queryKey: communityKeys.channels(params),
    queryFn: () => communityApi.listChannels(params),
  })
}

export function useThreads(channelId: string, params?: PaginationParams) {
  return useQuery({
    queryKey: communityKeys.threads(channelId, params),
    queryFn: () => communityApi.listThreads(channelId, params),
    enabled: !!channelId,
  })
}

export function useThread(threadId: string) {
  return useQuery({
    queryKey: communityKeys.thread(threadId),
    queryFn: () => communityApi.getThread(threadId),
    enabled: !!threadId,
  })
}

export function useCreateThread() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: communityApi.createThread,
    onSuccess: (thread) => {
      queryClient.invalidateQueries({
        queryKey: communityKeys.threads(thread.channelId),
      })
    },
  })
}

export function useCommunityInfo() {
  return useQuery({
    queryKey: [...communityKeys.all, 'info'] as const,
    queryFn: () => communityApi.getCommunity(),
    staleTime: 10 * 60 * 1000,
  })
}
