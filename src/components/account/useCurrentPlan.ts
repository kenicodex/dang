import {
  useSubscription,
  useSubscriptionTiers,
} from '@/api/hooks/subscriptions.hooks'
import type { MembershipPlan } from '@/types/subscriptions'
import { toCurrentPlan } from './billing.data'

/**
 * Finds the plan the active subscription (GET /payments/subscriptions/me) is on.
 * That response has no published schema, so the plan is matched by id first,
 * then by tier key, reading the fields it may use.
 */
function planOfSubscription(
  tiers: MembershipPlan[],
  subscription: unknown,
): MembershipPlan | undefined {
  if (!subscription || typeof subscription !== 'object') return undefined
  const s = subscription as Record<string, any>

  const planId: unknown = s.planId ?? s.plan?.id
  if (typeof planId === 'string') {
    const byId = tiers.find((t) => t.id === planId)
    if (byId) return byId
  }

  const tierValue = s.plan?.tier ?? s.tier
  const tierKey =
    typeof tierValue === 'string'
      ? tierValue
      : (tierValue?.tier ?? tierValue?.slug ?? tierValue?.name)
  if (typeof tierKey === 'string') {
    const key = tierKey.toUpperCase()
    return tiers.find((t) => t.tier.toUpperCase() === key)
  }
  return undefined
}

/** The member's current plan, from the active subscription. */
export function useCurrentPlan() {
  const tiers = useSubscriptionTiers()
  const subscription = useSubscription()

  return {
    plan: toCurrentPlan(
      planOfSubscription(tiers.data ?? [], subscription.data),
      subscription.data,
    ),
    isLoading: subscription.isLoading || tiers.isLoading,
  }
}
