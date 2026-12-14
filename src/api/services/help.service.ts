import { toArray, toObject } from '@/api/normalize'
import type { ApiClientInterface } from '@/api/client'
import { apiClient } from '@/api/client'
import type {
  HelpArticle,
  HelpCategory,
  HelpCategoryDetail,
  HelpQuestionSummary,
} from '@/types/support'

export interface HelpFeedbackInput {
  helpful: boolean
}

export interface HelpService {
  listCategories: () => Promise<HelpCategory[]>
  getCategory: (id: string) => Promise<HelpCategoryDetail | undefined>
  search: (q: string) => Promise<HelpQuestionSummary[]>
  getArticle: (id: string) => Promise<HelpArticle | undefined>
  /** One vote per member. Voting again changes it. */
  voteArticle: (id: string, input: HelpFeedbackInput) => Promise<void>
}

export function createHelpService(
  client: ApiClientInterface = apiClient,
): HelpService {
  return {
    listCategories: () =>
      client.get('/help/categories').then((v) => toArray<HelpCategory>(v)),
    getCategory: (id) =>
      client
        .get(`/help/categories/${encodeURIComponent(id)}`)
        .then((v) => toObject<HelpCategoryDetail>(v)),
    search: (q) =>
      client
        .get('/help/search', { q })
        .then((v) => toArray<HelpQuestionSummary>(v)),
    getArticle: (id) =>
      client
        .get(`/help/articles/${encodeURIComponent(id)}`)
        .then((v) => toObject<HelpArticle>(v)),
    voteArticle: (id, input) =>
      client.post(`/help/articles/${encodeURIComponent(id)}/feedback`, input),
  }
}

export const helpApi: HelpService = createHelpService()
