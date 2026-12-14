// Payments response shapes are not published in the spec. These are guesses from
// the endpoint descriptions. Verify against real responses before relying on them.

export type PaymentProvider = 'PAYSTACK' | 'FLUTTERWAVE' | 'STRIPE'
export type PaymentMethodKind =
  'CARD' | 'APPLE_PAY' | 'MOBILE_MONEY' | 'BANK_TRANSFER'
export type Currency = 'NGN' | 'GBP' | 'USD' | 'EUR'
export type BillingCycle = 'MONTHLY' | 'ANNUAL'
export type PaymentStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'REFUNDED'
export type PaymentKind = 'MEMBERSHIP' | 'EVENT_TICKET' | 'COURSE' | 'OTHER'

export interface InitializeSubscriptionInput {
  provider: PaymentProvider
  planId?: string
  tier?: 'BABY' | 'BOSS' | 'LEADER'
  billingCycle: BillingCycle
  currency: Currency
  method?: PaymentMethodKind
  saveCard?: boolean
}

/** Checkout details returned when a subscription or payment starts. */
export interface CheckoutSession {
  checkoutUrl?: string
  reference?: string
  [key: string]: unknown
}

export interface SavedCard {
  id: string
  brand?: string
  last4?: string
  expMonth?: number
  expYear?: number
  isDefault?: boolean
  [key: string]: unknown
}

export interface PaymentMethodOption {
  method: PaymentMethodKind
  label?: string
  [key: string]: unknown
}

export interface PaymentRecord {
  id: string
  status?: PaymentStatus
  kind?: PaymentKind
  amount?: number
  currency?: Currency
  createdAt?: string
  description?: string
  [key: string]: unknown
}

export interface PaymentQuery {
  q?: string
  status?: PaymentStatus
  kind?: PaymentKind
  from?: string
  to?: string
}

export interface PauseSubscriptionInput {
  months: 1 | 2 | 3
}

export interface BuyCourseInput {
  provider?: PaymentProvider
  payWith: 'MONEY' | 'POINTS'
  method?: PaymentMethodKind
  saveCard?: boolean
  savedCardId?: string
}
