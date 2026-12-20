import { useMemo } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { perksApi } from '@/api/services/perks.service'
import { toMemberDrops } from '@/components/commerce/perks.mappers'
import type { ApplyTesterRequest, SubmitFeedbackRequest } from '@/types/perks'

export const perksKeys = {
  discount: ['perks', 'discount', 'me'] as const,
  drops: ['perks', 'drops'] as const,
  purchaseLink: (dropId: string) => ['perks', 'drops', dropId, 'link'] as const,
  myApplications: ['perks', 'testers', 'me'] as const,
}

export function useMemberDiscount() {
  return useQuery({
    queryKey: perksKeys.discount,
    queryFn: () => perksApi.getMyDiscount(),
  })
}

export function useDrops() {
  return useQuery({
    queryKey: perksKeys.drops,
    queryFn: () => perksApi.listDrops(),
  })
}

/** Drops mapped for the member screens, with my tester application merged in. */
export function useMemberDrops() {
  const drops = useDrops()
  const applications = useMyTesterApplications()
  const data = useMemo(
    () =>
      drops.data
        ? toMemberDrops(drops.data, applications.data ?? [])
        : undefined,
    [drops.data, applications.data],
  )
  const refetchDrops = drops.refetch
  const refetchApplications = applications.refetch
  return useMemo(
    () => ({
      data,
      isLoading: drops.isLoading,
      isError: drops.isError,
      refetch: () => {
        refetchDrops()
        refetchApplications()
      },
    }),
    [data, drops.isLoading, drops.isError, refetchDrops, refetchApplications],
  )
}

export function usePurchaseLink(dropId: string, enabled = true) {
  return useQuery({
    queryKey: perksKeys.purchaseLink(dropId),
    queryFn: () => perksApi.getPurchaseLink(dropId),
    enabled: enabled && dropId.length > 0,
  })
}

export function useMyTesterApplications() {
  return useQuery({
    queryKey: perksKeys.myApplications,
    queryFn: () => perksApi.listMyApplications(),
  })
}

export function useApplyToTest() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ApplyTesterRequest) => perksApi.applyToTest(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: perksKeys.myApplications })
      queryClient.invalidateQueries({ queryKey: perksKeys.drops })
    },
  })
}

export function useSubmitTesterFeedback() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      applicationId,
      input,
    }: {
      applicationId: string
      input: SubmitFeedbackRequest
    }) => perksApi.submitFeedback(applicationId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: perksKeys.myApplications })
    },
  })
}
