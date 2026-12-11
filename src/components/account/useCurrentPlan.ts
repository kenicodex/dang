import { useSubscription } from '@/api/hooks/subscriptions.hooks'
import { toCurrentPlan } from './billing.data'

/** The member's current plan from GET /subscription, or null when there is none. */
export function useCurrentPlan() {
  const query = useSubscription()
  return { ...query, plan: toCurrentPlan(query.data) }
}
