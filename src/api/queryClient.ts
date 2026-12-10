import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      // The API client already retries GETs (2 attempts). Retrying again here would multiply
      // a failing request to 4 attempts, each with a long timeout, so React Query does not retry.
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
})
