import { toObject, toPage } from '@/api/normalize'
import type { ApiClientInterface } from '@/api/client'
import { apiClient } from '@/api/client'
import type {
  Channel,
  CreateThreadInput,
  Post,
  Thread,
} from '@/types/community'
import type { Paginated, PaginationParams } from '@/types/common'
import type { CommunityInfo } from '@/types/support'

export interface CommunityService {
  /** Community name, tagline, default home tab, guidelines, support email and branding. */
  getCommunity: () => Promise<CommunityInfo>
  listChannels: (params?: PaginationParams) => Promise<Paginated<Channel>>
  listThreads: (
    channelId: string,
    params?: PaginationParams,
  ) => Promise<Paginated<Thread>>
  getThread: (
    threadId: string,
  ) => Promise<(Thread & { posts: Post[] }) | undefined>
  createThread: (input: CreateThreadInput) => Promise<Thread>
}

export function createCommunityService(
  client: ApiClientInterface = apiClient,
): CommunityService {
  return {
    getCommunity: () => client.get<CommunityInfo>('/community'),
    listChannels: (params) =>
      client.get('/channels', params as any).then((v) => toPage(v)),
    listThreads: (channelId, params) =>
      client
        .get(`/channels/${channelId}/threads`, params as any)
        .then((v) => toPage(v)),
    getThread: (threadId) =>
      client
        .get(`/threads/${threadId}`)
        .then((v) => toObject<Thread & { posts: Post[] }>(v)),
    createThread: (input) => client.post('/threads', input),
  }
}

export const communityApi: CommunityService = createCommunityService()
