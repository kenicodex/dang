import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { helpApi } from '@/api/services/help.service'

export const helpKeys = {
  all: ['help'] as const,
  categories: ['help', 'categories'] as const,
  category: (id: string) => ['help', 'category', id] as const,
  search: (q: string) => ['help', 'search', q] as const,
  article: (id: string) => ['help', 'article', id] as const,
}

export function useHelpCategories() {
  return useQuery({
    queryKey: helpKeys.categories,
    queryFn: () => helpApi.listCategories(),
    staleTime: 10 * 60 * 1000,
  })
}

export function useHelpCategory(id: string) {
  return useQuery({
    queryKey: helpKeys.category(id),
    queryFn: () => helpApi.getCategory(id),
    enabled: id.length > 0,
  })
}

export function useHelpSearch(query: string) {
  const q = query.trim()
  return useQuery({
    queryKey: helpKeys.search(q),
    queryFn: () => helpApi.search(q),
    enabled: q.length > 0,
  })
}

export function useHelpArticle(id: string) {
  return useQuery({
    queryKey: helpKeys.article(id),
    queryFn: () => helpApi.getArticle(id),
    enabled: id.length > 0,
  })
}

export function useVoteHelpArticle() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, helpful }: { id: string; helpful: boolean }) =>
      helpApi.voteArticle(id, { helpful }),
    onSuccess: (_data, { id }) => {
      queryClient.invalidateQueries({ queryKey: helpKeys.article(id) })
    },
  })
}
