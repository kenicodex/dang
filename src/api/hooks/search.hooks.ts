import { keepPreviousData, useQuery } from '@tanstack/react-query'

import { searchApi, type SearchParams } from '@/api/services/search.service'

export const searchKeys = {
  everything: (params: SearchParams) =>
    ['search', 'everything', params] as const,
}

export function useSearchEverything(params: SearchParams) {
  return useQuery({
    queryKey: searchKeys.everything(params),
    queryFn: () => searchApi.searchEverything(params),
    enabled: params.q.trim().length > 0,
    placeholderData: keepPreviousData,
  })
}
