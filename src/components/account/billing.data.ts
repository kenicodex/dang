import type {
  MembershipPlan,
  Subscription,
  Invoice,
  InvoiceStatus,
} from '@/types/subscriptions'
import type { PaymentRecord } from '@/types/payments'

export interface CurrentPlan {
  name: string
  monthlyPrice: number
  currency: string
  renewalDate?: Date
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
  /** Monthly price in major units (naira, dollars). */
  monthly: number
  /** Annual price in major units, when the plan has an annual cycle. */
  annual?: number
  currency: string
  features: string[]
}

export type PaymentMethodKind = 'card' | 'wallet'

export interface PaymentMethodOption {
  id: string
  kind: PaymentMethodKind
  label: string
  isCurrent?: boolean
}

/** Payment history rows are real invoices from the API. */
export type PaymentHistoryItem = Invoice

export const PAUSE_DURATIONS = [1, 2, 3]

export const CANCELLATION_LOSSES = [
  '10 courses/month',
  'Anonymous posting',
  'Data export',
  'Priority support',
]

/**
 * The member's current plan: the tier whose `tier` key matches `membershipTier`
 * from /users/me. The renewal date comes from the subscription when there is one.
 */
export function toCurrentPlan(
  plan: MembershipPlan | undefined,
  subscription?: Subscription | null,
): CurrentPlan | null {
  if (!plan) return null
  const option = toPlanTier(plan)
  return {
    name: option.label,
    monthlyPrice: option.monthly,
    currency: option.currency,
    renewalDate: subscription?.currentPeriodEnd,
    features: option.features,
  }
}

const ACCESS_LABELS: Record<string, string> = {
  community: 'Community access',
  liveSessions: 'Live sessions',
  leaderboard: 'Leaderboard',
  innerCircle: 'Inner Circle',
}

/** Price for a billing cycle in major units, in the preferred currency or the first one listed. */
export function planPrice(
  plan: MembershipPlan,
  cycle: 'MONTHLY' | 'ANNUAL',
  currency = 'NGN',
): { amount: number; currency: string } | null {
  const block = plan.billingCycles.find((b) => b.cycle === cycle)
  const price =
    block?.prices.find((p) => p.currency === currency) ?? block?.prices[0]
  return price
    ? { amount: price.amountMinorUnits / 100, currency: price.currency }
    : null
}

/** Maps a membership plan from GET /payments/tiers to a plan-picker option. */
export function toPlanTier(plan: MembershipPlan, currency = 'NGN'): PlanTier {
  const monthly = planPrice(plan, 'MONTHLY', currency)
  const annual = planPrice(plan, 'ANNUAL', currency)
  const features = plan.benefits.length
    ? plan.benefits
    : Object.entries(plan.access)
        .filter(([, on]) => on)
        .map(([key]) => ACCESS_LABELS[key])
        .filter((label): label is string => !!label)
  return {
    key: plan.id,
    label: plan.title,
    recommended: plan.recommended,
    description: plan.description ?? '',
    monthly: monthly?.amount ?? 0,
    annual: annual?.amount,
    currency: monthly?.currency ?? currency,
    features,
  }
}

export function invoiceDescription(invoice: Invoice) {
  return invoice.lineItems[0]?.description ?? invoice.number
}

export function invoiceDate(invoice: Invoice) {
  return invoice.paidAt ?? invoice.periodStart
}

export function formatNaira(amount: number | null | undefined) {
  return `₦${(Number.isFinite(amount) ? (amount as number) : 0).toLocaleString('en-NG')}`
}

export function formatMoney(amount: number, currency: string) {
  return currency === 'NGN'
    ? formatNaira(amount)
    : `${currency} ${(Number.isFinite(amount) ? amount : 0).toLocaleString('en-US')}`
}

export function formatPlanDate(date?: Date | null) {
  if (!date) return '—'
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
