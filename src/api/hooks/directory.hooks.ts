import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { directoryApi } from '@/api/services/directory.service'
import type { PaginationParams } from '@/types/common'
import type {
  AppealInput,
  BusinessInput,
  DirectoryBusinessFilters,
  ResubmitVerificationInput,
  UpdateBusinessInput,
  VerificationRequestInput,
} from '@/types/directory'

export const directoryKeys = {
  all: ['directory'] as const,
  businesses: (params?: DirectoryBusinessFilters) =>
    ['directory', 'businesses', params ?? {}] as const,
  filters: ['directory', 'filters'] as const,
  services: (q?: string) => ['directory', 'services', q ?? ''] as const,
  mine: ['directory', 'mine'] as const,
  saved: (params?: PaginationParams) =>
    ['directory', 'saved', params ?? {}] as const,
  business: (id: string) => ['directory', 'business', id] as const,
  insights: (id: string, days: number) =>
    ['directory', 'insights', id, days] as const,
}

export function useDirectoryBusinesses(params?: DirectoryBusinessFilters) {
  return useQuery({
    queryKey: directoryKeys.businesses(params),
    queryFn: () => directoryApi.listBusinesses(params),
  })
}

export function useDirectoryFilters() {
  return useQuery({
    queryKey: directoryKeys.filters,
    queryFn: () => directoryApi.getFilters(),
    staleTime: 10 * 60 * 1000,
  })
}

export function useOfficialServices(q?: string) {
  return useQuery({
    queryKey: directoryKeys.services(q),
    queryFn: () => directoryApi.listOfficialServices(q),
    staleTime: 10 * 60 * 1000,
  })
}

export function useMyBusinesses() {
  return useQuery({
    queryKey: directoryKeys.mine,
    queryFn: () => directoryApi.listMyBusinesses(),
  })
}

export function useSavedBusinesses(params?: PaginationParams) {
  return useQuery({
    queryKey: directoryKeys.saved(params),
    queryFn: () => directoryApi.listSavedBusinesses(params),
  })
}

export function useDirectoryBusiness(id: string, source?: 'qr') {
  return useQuery({
    queryKey: [...directoryKeys.business(id), source ?? ''] as const,
    queryFn: () => directoryApi.getBusiness(id, source),
    enabled: id.length > 0,
  })
}

export function useBusinessInsights(id: string, days: 7 | 30 | 90 = 30) {
  return useQuery({
    queryKey: directoryKeys.insights(id, days),
    queryFn: () => directoryApi.getInsights(id, days),
    enabled: id.length > 0,
  })
}

/** Invalidates everything that can change when a business is edited. */
function useDirectoryInvalidate() {
  const queryClient = useQueryClient()
  return (id?: string) => {
    queryClient.invalidateQueries({ queryKey: directoryKeys.all })
    if (id) {
      queryClient.invalidateQueries({ queryKey: directoryKeys.business(id) })
    }
  }
}

export function useCreateBusiness() {
  const invalidate = useDirectoryInvalidate()
  return useMutation({
    mutationFn: (input: BusinessInput) => directoryApi.createBusiness(input),
    onSuccess: () => invalidate(),
  })
}

export function useUpdateBusiness() {
  const invalidate = useDirectoryInvalidate()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateBusinessInput }) =>
      directoryApi.updateBusiness(id, input),
    onSuccess: (_data, { id }) => invalidate(id),
  })
}

export function useDeleteBusiness() {
  const invalidate = useDirectoryInvalidate()
  return useMutation({
    mutationFn: (id: string) => directoryApi.deleteBusiness(id),
    onSuccess: (_data, id) => invalidate(id),
  })
}

export function useSaveBusiness() {
  const invalidate = useDirectoryInvalidate()
  return useMutation({
    mutationFn: ({ id, saved }: { id: string; saved: boolean }) =>
      saved ? directoryApi.saveBusiness(id) : directoryApi.unsaveBusiness(id),
    onSuccess: (_data, { id }) => invalidate(id),
  })
}

export function useArchiveBusiness() {
  const invalidate = useDirectoryInvalidate()
  return useMutation({
    mutationFn: ({ id, archived }: { id: string; archived: boolean }) =>
      archived
        ? directoryApi.archiveBusiness(id)
        : directoryApi.restoreBusiness(id),
    onSuccess: (_data, { id }) => invalidate(id),
  })
}

export function useRequestVerification() {
  const invalidate = useDirectoryInvalidate()
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string
      input: VerificationRequestInput
    }) => directoryApi.requestVerification(id, input),
    onSuccess: (_data, { id }) => invalidate(id),
  })
}

export function useResubmitVerification() {
  const invalidate = useDirectoryInvalidate()
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string
      input: ResubmitVerificationInput
    }) => directoryApi.resubmitVerification(id, input),
    onSuccess: (_data, { id }) => invalidate(id),
  })
}

export function useWithdrawVerification() {
  const invalidate = useDirectoryInvalidate()
  return useMutation({
    mutationFn: (id: string) => directoryApi.withdrawVerification(id),
    onSuccess: (_data, id) => invalidate(id),
  })
}

export function useAppealRejection() {
  const invalidate = useDirectoryInvalidate()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: AppealInput }) =>
      directoryApi.appealRejection(id, input),
    onSuccess: (_data, { id }) => invalidate(id),
  })
}
