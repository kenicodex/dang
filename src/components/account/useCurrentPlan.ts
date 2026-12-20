import { useMe } from '@/api/hooks/users.hooks'
import {
  useSubscription,
  useSubscriptionTiers,
} from '@/api/hooks/subscriptions.hooks'
import { toCurrentPlan } from './billing.data'

/**
 * The member's current plan. The plan is the tier whose `tier` key matches
 * `membershipTier` on /users/me; the renewal date comes from the subscription.
 */
export function useCurrentPlan() {
  const me = useMe()
  const tiers = useSubscriptionTiers()
  const subscription = useSubscription()

  const membership = me.data?.membershipTier?.toUpperCase()
  const matched = membership
    ? (tiers.data ?? []).find((t) => t.tier.toUpperCase() === membership)
    : undefined

  return {
    plan: toCurrentPlan(matched, subscription.data),
    isLoading: me.isLoading || tiers.isLoading,
  }
}
