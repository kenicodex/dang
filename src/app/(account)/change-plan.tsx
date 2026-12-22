import { LoadingState } from '@/components/ui/ContentState'
import { Icon } from '@/components/ui/Icon'
import { useTheme } from '@/hooks/use-theme'
import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { usePaystack } from 'react-native-paystack-webview'

import {
  useChangePlan,
  useSubscriptionTiers,
} from '@/api/hooks/subscriptions.hooks'
import {
  PlanChangeSheet,
  formatNaira,
  toPlanTier,
  useCurrentPlan,
} from '@/components/account'
import { FlowScreen } from '@/components/flow/FlowScreen'
import { StepHeader } from '@/components/flow/StepHeader'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Text } from '@/components/ui/Text'
import { usePullToRefresh } from '@/hooks/usePullToRefresh'
import { useAuthStore } from '@/store/useAuthStore'
import { useUIStore } from '@/store/useUIStore'
import { colors } from '@/theme/colors'

type BillingCycle = 'monthly' | 'yearly'

export default function ChangePlanScreen() {
  const theme = useTheme()
  const { refreshControl } = usePullToRefresh()
  const router = useRouter()
  const { data: tiers = [], isLoading: tiersLoading } = useSubscriptionTiers()
  const { plan: currentPlan } = useCurrentPlan()
  // Free plans have no price, so they are not offered for payment.
  const planTiers = tiers
    .filter((p) => p.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((p) => toPlanTier(p))
    .filter((p) => p.monthly > 0 || (p.annual ?? 0) > 0)
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [cycle, setCycle] = useState<BillingCycle>('yearly')
  const [sheetVisible, setSheetVisible] = useState(false)
  const changePlan = useChangePlan()
  const queryClient = useQueryClient()
  const { popup } = usePaystack()
  const authEmail = useAuthStore((s) => s.user?.email)
  const showToast = useUIStore((s) => s.showToast)
  const plan = planTiers.find((p) => p.key === selectedKey) ?? planTiers[0]
  if (tiersLoading) {
    return (
      <FlowScreen>
        <StepHeader onBack={() => router.back()} />
        <LoadingState variant="detail" />
      </FlowScreen>
    )
  }
  if (!plan) {
    return (
      <FlowScreen>
        <StepHeader onBack={() => router.back()} />
        <EmptyState title="No plans available" />
      </FlowScreen>
    )
  }
  // Annual price comes from the plan's ANNUAL cycle; fall back to 12 months if it has none.
  const yearly = plan.annual ?? plan.monthly * 12
  const yearlyMonthlyEquivalent = Math.round(yearly / 12)
  const amount = cycle === 'yearly' ? yearly : plan.monthly
  const isCurrentPlan = plan.label === currentPlan?.name

  return (
    <FlowScreen>
      <StepHeader onBack={() => router.back()} />

      <ScrollView
        refreshControl={refreshControl}
        style={styles.scroll}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <Text variant="h2" style={styles.title}>
          Choose your plan
        </Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>
          All plans include daily prayers, community access, and streaks.
          Upgrade anytime.
        </Text>

        <View
          style={[styles.segmentTrack, { backgroundColor: theme.surfaceAlt }]}
        >
          {planTiers.map((option) => {
            const isSelected = option.key === plan.key
            return (
              <View key={option.key} style={styles.segmentItemWrapper}>
                {option.recommended && (
                  <View style={styles.recommendedBadge}>
                    <Text style={styles.recommendedText}>recommended</Text>
                  </View>
                )}
                <Pressable
                  onPress={() => setSelectedKey(option.key)}
                  style={[
                    styles.segmentItem,
                    isSelected && [
                      styles.segmentItemSelected,
                      { backgroundColor: theme.surface },
                    ],
                  ]}
                >
                  <Text
                    style={[
                      [styles.segmentLabel, { color: theme.textMuted }],
                      isSelected && [
                        styles.segmentLabelSelected,
                        { color: theme.text },
                      ],
                    ]}
                    numberOfLines={1}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              </View>
            )
          })}
        </View>

        <View style={[styles.card, { backgroundColor: theme.surface }]}>
          <Text variant="h3">{plan.label}</Text>
          <Text style={[styles.cardSubtitle, { color: theme.textMuted }]}>
            Benefits
          </Text>
          <View style={styles.divider} />

          <View style={styles.featureList}>
            {(plan.features ?? []).map((feature) => (
              <View key={feature} style={styles.featureRow}>
                <View style={styles.featureIcon}>
                  <Icon
                    name="checkmark"
                    size={12}
                    tintColor={colors.light.primary[600]}
                    weight="bold"
                  />
                </View>
                <Text style={[styles.featureLabel, { color: theme.text }]}>
                  {feature}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.pricingRow}>
          <Pressable
            onPress={() => setCycle('monthly')}
            style={[
              [
                styles.pricingCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ],
              cycle === 'monthly' && styles.pricingCardSelected,
            ]}
          >
            <View style={styles.pricingHeader}>
              <Text style={[styles.pricingLabel, { color: theme.textMuted }]}>
                Monthly
              </Text>
              <View
                style={[
                  [styles.radio, { borderColor: theme.border }],
                  cycle === 'monthly' && styles.radioSelected,
                ]}
              >
                {cycle === 'monthly' && <View style={styles.radioDot} />}
              </View>
            </View>
            <Text style={[styles.pricingPrice, { color: theme.text }]}>
              {formatNaira(plan.monthly)}/mo
            </Text>
            <Text style={[styles.pricingCaption, { color: theme.textMuted }]}>
              Billed monthly
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setCycle('yearly')}
            style={[
              [
                styles.pricingCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ],
              cycle === 'yearly' && styles.pricingCardSelected,
            ]}
          >
            <View style={styles.pricingHeader}>
              <View
                style={[
                  styles.saveBadge,
                  { backgroundColor: theme.successSoft },
                ]}
              >
                <Text style={[styles.saveBadgeText, { color: theme.success }]}>
                  Save 20%
                </Text>
              </View>
              <View
                style={[
                  [styles.radio, { borderColor: theme.border }],
                  cycle === 'yearly' && styles.radioSelected,
                ]}
              >
                {cycle === 'yearly' && <View style={styles.radioDot} />}
              </View>
            </View>
            <Text style={[styles.pricingStrike, { color: theme.textSoft }]}>
              {formatNaira(plan.monthly * 12)}
            </Text>
            <Text style={[styles.pricingPrice, { color: theme.text }]}>
              {formatNaira(yearlyMonthlyEquivalent)}/mo
            </Text>
            <Text style={[styles.pricingCaption, { color: theme.textMuted }]}>
              {formatNaira(yearly)}/mo · Billed annually
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title={`Continue with ${plan.label}`}
          size="lg"
          style={styles.cta}
          disabled={amount <= 0}
          onPress={() => {
            if (amount > 0) setSheetVisible(true)
          }}
        />
        <Text style={[styles.legal, { color: theme.textSoft }]}>
          Cancel anytime. Plans auto-renew until cancelled.
        </Text>
      </View>

      <PlanChangeSheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
        plan={plan}
        cycle={cycle}
        amount={amount}
        isCurrentPlan={isCurrentPlan}
        onConfirmed={(methodLabel, method) =>
          changePlan.mutate(
            {
              planId: plan.key,
              billingCycle: cycle === 'yearly' ? 'ANNUAL' : 'MONTHLY',
              method,
            },
            {
              onSuccess: (session) => {
                // Replace the change-plan screen so the success screen never returns to it.
                const goToSuccess = () =>
                  router.replace({
                    pathname: '/(account)/change-plan-success',
                    params: {
                      planLabel: plan.label,
                      amount: String(amount),
                      cycle,
                      methodLabel,
                    },
                  })
                // No payment due (for example a credit covers it): the plan has changed now.
                if (!session?.reference || !authEmail) {
                  goToSuccess()
                  return
                }
                // The server created the pending subscription under this reference; Paystack's webhook confirms it.
                popup.checkout({
                  email: authEmail,
                  // Plan prices are in naira. The Paystack library converts to kobo itself.
                  amount: Math.round(amount),
                  reference: session.reference,
                  onSuccess: () => {
                    queryClient.invalidateQueries({
                      queryKey: ['subscriptions'],
                    })
                    queryClient.invalidateQueries({ queryKey: ['users', 'me'] })
                    goToSuccess()
                  },
                  onCancel: () => showToast('Payment cancelled.', 'info'),
                  onError: () =>
                    showToast('Payment could not be completed.', 'error'),
                })
              },
              onError: (e) =>
                showToast(
                  e instanceof Error ? e.message : 'Could not change plan.',
                  'error',
                ),
            },
          )
        }
      />
    </FlowScreen>
  )
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  container: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  title: {
    textAlign: 'center',
    marginTop: 8,
  },
  subtitle: {
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 20,
    paddingHorizontal: 8,
  },
  segmentTrack: {
    flexDirection: 'row',
    borderRadius: 999,
    padding: 4,
    marginBottom: 16,
  },
  segmentItemWrapper: {
    flex: 1,
    position: 'relative',
  },
  recommendedBadge: {
    position: 'absolute',
    top: -14,
    alignSelf: 'center',
    backgroundColor: colors.light.primary[500],
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    zIndex: 1,
  },
  recommendedText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.light.neutral.white,
  },
  segmentItem: {
    paddingVertical: 10,
    borderRadius: 999,
    alignItems: 'center',
  },
  segmentItemSelected: {},
  segmentLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  segmentLabelSelected: {},
  card: {
    borderRadius: 20,
    padding: 18,
  },
  cardSubtitle: {
    marginTop: 6,
  },
  divider: {
    height: 1,
    backgroundColor: colors.light.border,
    marginVertical: 16,
  },
  featureList: {
    gap: 16,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  featureIcon: {
    width: 28,
    height: 28,
    borderRadius: 10,
    backgroundColor: 'rgba(102,96,224,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureLabel: {
    flex: 1,
    fontSize: 14,
  },
  pricingRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  pricingCard: {
    flex: 1,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1.5,
  },
  pricingCardSelected: {
    borderColor: colors.light.primary[500],
  },
  pricingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pricingLabel: {
    fontSize: 13,
  },
  saveBadge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  saveBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
  },
  radioSelected: {
    borderColor: colors.light.primary[500],
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.light.primary[500],
  },
  pricingStrike: {
    fontSize: 12,
    textDecorationLine: 'line-through',
    marginTop: 10,
  },
  pricingPrice: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 2,
  },
  pricingCaption: {
    fontSize: 11,
    marginTop: 2,
  },
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    paddingTop: 12,
  },
  cta: {
    borderRadius: 999,
  },
  legal: {
    textAlign: 'center',
    fontSize: 12,
    marginTop: 10,
  },
})
