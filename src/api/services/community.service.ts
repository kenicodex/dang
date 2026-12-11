import { toObject, toPage } from '@/api/normalize'
import type { ApiClientInterface } from '@/api/client'
import { apiClient } from '@/api/client'
import type {
  Channel,
  CreateThreadInput,
  Post,
  SearchFilters,
  SearchResults,
  Thread,
} from '@/types/community'
import type { Paginated, PaginationParams } from '@/types/common'

export interface CommunityService {
  listChannels: (params?: PaginationParams) => Promise<Paginated<Channel>>
  listThreads: (
    channelId: string,
    params?: PaginationParams,
  ) => Promise<Paginated<Thread>>
  getThread: (
    threadId: string,
  ) => Promise<(Thread & { posts: Post[] }) | undefined>
  createThread: (input: CreateThreadInput) => Promise<Thread>
  search: (query: string, filters?: SearchFilters) => Promise<SearchResults>
}

export function createCommunityService(
  client: ApiClientInterface = apiClient,
): CommunityService {
  return {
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
    search: (query, filters) =>
      client.get('/search', { q: query, ...(filters as any) }),
  }
}

export const communityApi: CommunityService = createCommunityService()
