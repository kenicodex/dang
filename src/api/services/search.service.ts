import type { ApiClientInterface } from '@/api/client'
import { apiClient } from '@/api/client'
import type { Post } from '@/api/services/posts.service'
import type { Space } from '@/api/services/spaces.service'
import type { Course } from '@/types/learning'
import type { Event } from '@/types/events'

export type SearchSection =
  'members' | 'posts' | 'spaces' | 'events' | 'courses' | 'businesses' | 'help'

export interface SearchParams {
  q: string
  /** Only these sections. Omit for all of them. */
  types?: SearchSection[]
  /** Most results per section. Backend default is 5. */
  limit?: number
}

/**
 * Member and business/help item shapes are not published in the docs; the
 * fields below are a guess. Post, space, event and course use the existing types.
 */
export interface SearchMember {
  id: string
  displayName: string
  avatarUrl?: string
  handle?: string
}

export interface SearchBusiness {
  id: string
  name: string
  [key: string]: unknown
}

export interface SearchHelpItem {
  id: string
  title: string
  [key: string]: unknown
}

/** Every section is always present; sections not asked for come back empty. */
export interface SearchResults {
  query: string
  members: SearchMember[]
  posts: Post[]
  spaces: Space[]
  events: Event[]
  courses: Course[]
  businesses: SearchBusiness[]
  help: SearchHelpItem[]
}

export interface SearchService {
  searchEverything: (params: SearchParams) => Promise<SearchResults>
}

export function createSearchService(
  client: ApiClientInterface = apiClient,
): SearchService {
  return {
    searchEverything: ({ q, types, limit }) =>
      client.get<SearchResults>('/search', {
        q,
        ...(types?.length ? { types: types.join(',') } : {}),
        ...(limit ? { limit } : {}),
      }),
  }
}

export const searchApi: SearchService = createSearchService()
