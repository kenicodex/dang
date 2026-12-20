import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { subscriptionsApi } from '@/api/services/subscriptions.service'
import type {
  BillingCycle,
  Currency,
  InitializeSubscriptionInput,
  PauseSubscriptionInput,
  PaymentMethodKind,
  PaymentQuery,
} from '@/types/payments'

export const subscriptionsKeys = {
  all: ['subscriptions'] as const,
  tiers: () => [...subscriptionsKeys.all, 'tiers'] as const,
  current: () => [...subscriptionsKeys.all, 'current'] as const,
  payments: (params?: PaymentQuery) =>
    [...subscriptionsKeys.all, 'payments', params ?? {}] as const,
  methods: (currency: Currency) =>
    [...subscriptionsKeys.all, 'methods', currency] as const,
  cards: () => [...subscriptionsKeys.all, 'cards'] as const,
}

export function useSubscriptionTiers() {
  return useQuery({
    queryKey: subscriptionsKeys.tiers(),
    queryFn: () => subscriptionsApi.listTiers(),
  })
}

export function useSubscription() {
  return useQuery({
    queryKey: subscriptionsKeys.current(),
    queryFn: () => subscriptionsApi.getSubscription(),
  })
}

export function usePayments(params?: PaymentQuery) {
  return useQuery({
    queryKey: subscriptionsKeys.payments(params),
    queryFn: () => subscriptionsApi.listPayments(params),
  })
}

export function usePaymentMethods(currency: Currency) {
  return useQuery({
    queryKey: subscriptionsKeys.methods(currency),
    queryFn: () => subscriptionsApi.listPaymentMethods(currency),
  })
}

export function useSavedCards() {
  return useQuery({
    queryKey: subscriptionsKeys.cards(),
    queryFn: () => subscriptionsApi.listCards(),
  })
}

/** Refreshes everything the subscription and billing screens show. */
function useInvalidateBilling() {
  const queryClient = useQueryClient()
  return () =>
    queryClient.invalidateQueries({ queryKey: subscriptionsKeys.all })
}

export function useStartSubscription() {
  const invalidate = useInvalidateBilling()
  return useMutation({
    mutationFn: (input: InitializeSubscriptionInput) =>
      subscriptionsApi.startSubscription(input),
    onSuccess: invalidate,
  })
}

/**
 * Starts a plan change through the member checkout endpoint. It does not refresh
 * the plan: the screen does that once the payment succeeds, so a cancelled or
 * failed payment leaves the current plan as it was.
 */
export function useChangePlan() {
  return useMutation({
    mutationFn: (input: {
      planId: string
      billingCycle: BillingCycle
      method?: PaymentMethodKind
    }) =>
      subscriptionsApi
        .startSubscription({
          provider: 'PAYSTACK',
          currency: 'NGN',
          ...input,
        })
        .then((result) => {
          // DEBUG: payment initiation response
          console.log('[DEBUG] startSubscription response', { input, result })
          return result
        }),
  })
}

export function useCancelSubscription() {
  const invalidate = useInvalidateBilling()
  return useMutation({
    mutationFn: () => subscriptionsApi.cancelSubscription(),
    onSuccess: invalidate,
  })
}

export function usePauseSubscription() {
  const invalidate = useInvalidateBilling()
  return useMutation({
    mutationFn: (input: PauseSubscriptionInput) =>
      subscriptionsApi.pauseSubscription(input),
    onSuccess: invalidate,
  })
}

export function useResumeSubscription() {
  const invalidate = useInvalidateBilling()
  return useMutation({
    mutationFn: () => subscriptionsApi.resumeSubscription(),
    onSuccess: invalidate,
  })
}

export function useSetDefaultCard() {
  const invalidate = useInvalidateBilling()
  return useMutation({
    mutationFn: (id: string) => subscriptionsApi.setDefaultCard(id),
    onSuccess: invalidate,
  })
}

export function useRemoveCard() {
  const invalidate = useInvalidateBilling()
  return useMutation({
    mutationFn: (id: string) => subscriptionsApi.removeCard(id),
    onSuccess: invalidate,
  })
}
