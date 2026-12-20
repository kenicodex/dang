import { toArray } from '@/api/normalize'
import type { ApiClientInterface } from '@/api/client'
import { apiClient } from '@/api/client'
import type {
  MembershipPlan,
  Subscription,
  SubscriptionTier,
} from '@/types/subscriptions'
import type {
  CheckoutSession,
  Currency,
  InitializeSubscriptionInput,
  PauseSubscriptionInput,
  PaymentMethodOption,
  PaymentQuery,
  PaymentRecord,
  SavedCard,
} from '@/types/payments'

/** Covers the member /payments endpoints (plans, subscription, cards, history). */
export interface SubscriptionsService {
  listTiers: () => Promise<MembershipPlan[]>
  startSubscription: (
    input: InitializeSubscriptionInput,
  ) => Promise<CheckoutSession>
  getSubscription: () => Promise<Subscription | null>
  cancelSubscription: () => Promise<void>
  pauseSubscription: (input: PauseSubscriptionInput) => Promise<void>
  resumeSubscription: () => Promise<void>
  downloadReceiptsCsv: () => Promise<string>
  listPaymentMethods: (currency: Currency) => Promise<PaymentMethodOption[]>
  listCards: () => Promise<SavedCard[]>
  setDefaultCard: (id: string) => Promise<void>
  removeCard: (id: string) => Promise<void>
  listPayments: (params?: PaymentQuery) => Promise<PaymentRecord[]>
}

export function createSubscriptionsService(
  client: ApiClientInterface = apiClient,
): SubscriptionsService {
  return {
    listTiers: () => client.get('/payments/tiers').then((v) => toArray(v)),
    startSubscription: (input) => client.post('/payments/subscriptions', input),
    getSubscription: () => client.get('/payments/subscriptions/me'),
    cancelSubscription: () => client.patch('/payments/subscriptions/me/cancel'),
    pauseSubscription: (input) =>
      client.patch('/payments/subscriptions/me/pause', input),
    resumeSubscription: () => client.patch('/payments/subscriptions/me/resume'),
    downloadReceiptsCsv: () => client.get('/payments/me/receipts.csv'),
    listPaymentMethods: (currency) =>
      client
        .get('/payments/methods', { currency })
        .then((v) => toArray<PaymentMethodOption>(v)),
    listCards: () =>
      client.get('/payments/cards').then((v) => toArray<SavedCard>(v)),
    setDefaultCard: (id) => client.patch(`/payments/cards/${id}/default`),
    removeCard: (id) => client.delete(`/payments/cards/${id}`),
    listPayments: (params) =>
      client
        .get('/payments/me', params as any)
        .then((v) => toArray<PaymentRecord>(v)),
  }
}

export const subscriptionsApi: SubscriptionsService =
  createSubscriptionsService()
