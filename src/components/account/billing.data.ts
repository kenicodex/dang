import type {
  Subscription,
  SubscriptionTier,
  Invoice,
  InvoiceStatus,
} from '@/types/subscriptions'
import type { PaymentRecord } from '@/types/payments'

export interface CurrentPlan {
  name: string
  monthlyPrice: number
  currency: SubscriptionTier['currency']
  renewalDate: Date
  features: string[]
}

export interface SavedPaymentMethod {
  provider: string
  last4: string
}

export interface PlanTier {
  key: string
  label: string
  recommended?: boolean
  description: string
  monthly: number
  features: string[]
}

export type PaymentMethodKind = 'card' | 'wallet'

export interface PaymentMethodOption {
  id: string
  kind: PaymentMethodKind
  label: string
  isCurrent?: boolean
}

export const WALLET_PAYMENT_METHODS: PaymentMethodOption[] = [
  { id: 'apple-pay', kind: 'wallet', label: 'Apple Pay' },
  { id: 'paystack', kind: 'wallet', label: 'Paystack' },
  { id: 'flutterwave', kind: 'wallet', label: 'Flutterwave' },
]

/** Payment history rows are real invoices from the API. */
export type PaymentHistoryItem = Invoice

export const PAUSE_DURATIONS = [1, 2, 3]

export const CANCELLATION_LOSSES = [
  '10 courses/month',
  'Anonymous posting',
  'Data export',
  'Priority support',
]

/** Maps the API subscription to the shape the account screens render. */
export function toCurrentPlan(
  subscription: Subscription | null | undefined,
): CurrentPlan | null {
  if (!subscription) return null
  return {
    name: subscription.tier.name,
    monthlyPrice: subscription.tier.monthlyPrice,
    currency: subscription.currency,
    renewalDate: subscription.currentPeriodEnd,
    features: subscription.tier.features,
  }
}

/** Maps an API tier to a plan-picker option. */
export function toPlanTier(tier: SubscriptionTier): PlanTier {
  return {
    key: tier.id,
    label: tier.name,
    recommended: tier.isPopular,
    description: tier.description,
    monthly: tier.monthlyPrice,
    features: tier.features,
  }
}

export function invoiceDescription(invoice: Invoice) {
  return invoice.lineItems[0]?.description ?? invoice.number
}

export function invoiceDate(invoice: Invoice) {
  return invoice.paidAt ?? invoice.periodStart
}

export function formatNaira(amount: number) {
  return `₦${amount.toLocaleString('en-NG')}`
}

export function formatMoney(amount: number, currency: string) {
  return currency === 'NGN'
    ? formatNaira(amount)
    : `${currency} ${amount.toLocaleString('en-US')}`
}

export function formatPlanDate(date: Date) {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function addMonths(date: Date, months: number) {
  const next = new Date(date)
  next.setMonth(next.getMonth() + months)
  return next
}

/**
 * Shows a payment record with the invoice cards. The payments endpoint has no
 * invoice numbers or periods, so the record's id and date stand in for them.
 */
export function paymentToInvoice(payment: PaymentRecord): Invoice {
  const when = payment.createdAt ? new Date(payment.createdAt) : new Date(0)
  const status: InvoiceStatus =
    payment.status === 'SUCCESS'
      ? 'paid'
      : payment.status === 'REFUNDED'
        ? 'refunded'
        : payment.status === 'FAILED'
          ? 'void'
          : 'open'
  const amount = typeof payment.amount === 'number' ? payment.amount : 0
  return {
    id: payment.id,
    memberId: '',
    subscriptionId: '',
    number: payment.id,
    status,
    amount,
    currency: (payment.currency ?? 'NGN') as Invoice['currency'],
    periodStart: when,
    periodEnd: when,
    paidAt: status === 'paid' ? when : undefined,
    paymentAttempts: 0,
    lineItems: [
      {
        description: payment.description ?? payment.kind ?? 'Payment',
        quantity: 1,
        unitAmount: amount,
        totalAmount: amount,
      },
    ],
    createdAt: when,
    updatedAt: when,
  }
}
