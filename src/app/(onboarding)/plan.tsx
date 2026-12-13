import { useState } from 'react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'

import { FlowScreen } from '@/components/flow/FlowScreen'
import { StepHeader } from '@/components/flow/StepHeader'
import { Icon } from '@/components/ui/Icon'
import { Text } from '@/components/ui/Text'
import { Button } from '@/components/ui/Button'
import { ApiError } from '@/api/client'
import { useRegisterMutation } from '@/api/hooks/auth.hooks'
import { useUIStore } from '@/store/useUIStore'
import { colors } from '@/theme/colors'

/** Version of the terms shown to the user at sign-up. Bump when the terms change. */
const TERMS_VERSION = '2026-12'

type PlanKey = 'leader' | 'boss' | 'baby'
type BillingCycle = 'monthly' | 'yearly'

interface Plan {
  label: string
  recommended?: boolean
  monthly: number
  benefits: string[]
}

const PLANS: Record<PlanKey, Plan> = {
  leader: {
    label: 'Dang Leader',
    monthly: 25000,
    // TODO: replace with the Dang Leader benefit list once it is confirmed.
    benefits: [
      'Daily faith posts & reflections',
      'Community access & streaks',
      '1:1 mentorship calls',
      'VIP access to in-person events',
    ],
  },
  boss: {
    label: 'Dang Boss',
    recommended: true,
    monthly: 10000,
    benefits: [
      'Free expert led classes- 90 minutes',
      'Exclusive DANG product testing',
      'Monthly therapy session',
      'Member spotlight',
      'Access to newsletter',
      'BTS content',
      'Early access to resources',
      'Discount on products',
    ],
  },
  baby: {
    label: 'Dang Baby',
    monthly: 4000,
    // TODO: replace with the Dang Baby benefit list once it is confirmed.
    benefits: [
      'Daily faith posts & reflections',
      'Community access & streaks',
      'Basic prayer library',
    ],
  },
}

const PLAN_ORDER: PlanKey[] = ['leader', 'boss', 'baby']

function formatNaira(amount: number) {
  return `₦${amount.toLocaleString('en-US')}`
}

export default function PlanStepScreen() {
  const router = useRouter()
  const params = useLocalSearchParams<{
    firstName?: string
    lastName?: string
    handle?: string
    email?: string
    password?: string
    phone?: string
    industry?: string
  }>()
  const { mutateAsync: register, isPending } = useRegisterMutation()
  const showToast = useUIStore((s) => s.showToast)
  const [planKey, setPlanKey] = useState<PlanKey>('boss')
  const [cycle, setCycle] = useState<BillingCycle>('yearly')

  const plan = PLANS[planKey]
  const yearlyTotal = Math.round(plan.monthly * 12 * 0.8)
  const yearlyPerMonth = Math.round(yearlyTotal / 12)

  const handleContinue = async () => {
    const { firstName, lastName, handle, email, password } = params
    if (!firstName || !lastName || !handle || !email || !password) {
      showToast(
        'Some details are missing. Please start sign-up again.',
        'error',
      )
      router.replace('/(auth)/email')
      return
    }
    try {
      await register({
        email,
        password,
        displayName: handle,
        firstName,
        lastName,
        termsVersion: TERMS_VERSION,
        phone: params.phone,
        industry: params.industry,
      })
      router.push({
        pathname: '/(auth)/verify-email-code',
        params: { firstName, plan: plan.label },
      })
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Could not create your account. Please try again.'
      showToast(message, 'error')
    }
  }

  return (
    <FlowScreen>
      <StepHeader onBack={() => router.back()} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <Text variant="h2" style={styles.title}>
          Choose your plan
        </Text>
        <Text style={styles.subtitle}>
          All plans include daily prayers, community access, and streaks.
          Upgrade anytime.
        </Text>

        <View style={styles.tabs}>
          {PLAN_ORDER.map((key) => {
            const selected = key === planKey
            return (
              <View key={key} style={styles.tabWrapper}>
                {PLANS[key].recommended && (
                  <View style={styles.recommendedBadge}>
                    <Text style={styles.recommendedText}>recommended</Text>
                  </View>
                )}
                <Pressable
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  onPress={() => setPlanKey(key)}
                  style={[styles.tab, selected && styles.tabSelected]}
                >
                  <Text
                    style={[
                      styles.tabLabel,
                      selected && styles.tabLabelSelected,
                    ]}
                    numberOfLines={1}
                  >
                    {PLANS[key].label}
                  </Text>
                </Pressable>
              </View>
            )
          })}
        </View>

        <View style={styles.card}>
          <Text style={styles.planName}>{plan.label}</Text>
          <Text style={styles.benefitsTitle}>Benefits</Text>
          <View style={styles.divider} />
          {plan.benefits.map((benefit) => (
            <View key={benefit} style={styles.benefitRow}>
              <View style={styles.benefitIcon}>
                <Icon
                  name="checkmark"
                  size={14}
                  weight="bold"
                  tintColor={colors.light.primary[500]}
                />
              </View>
              <Text style={styles.benefitText}>{benefit}</Text>
            </View>
          ))}
        </View>

        <View style={styles.pricingRow}>
          <Pressable
            onPress={() => setCycle('monthly')}
            style={[
              styles.pricing,
              cycle === 'monthly' && styles.pricingSelected,
            ]}
          >
            <View style={styles.pricingHeader}>
              <Text style={styles.pricingLabel}>Monthly</Text>
              <Radio selected={cycle === 'monthly'} />
            </View>
            <Text style={styles.pricingPrice}>
              {formatNaira(plan.monthly)}
              <Text style={styles.pricingUnit}>/mo</Text>
            </Text>
            <Text style={styles.pricingCaption}>Billed monthly</Text>
          </Pressable>

          <Pressable
            onPress={() => setCycle('yearly')}
            style={[
              styles.pricing,
              cycle === 'yearly' && styles.pricingSelected,
            ]}
          >
            <View style={styles.pricingHeader}>
              <View style={styles.saveBadge}>
                <Text style={styles.saveText}>Save 20%</Text>
              </View>
              <Radio selected={cycle === 'yearly'} />
            </View>
            <Text style={styles.pricingPrice}>
              {formatNaira(yearlyTotal)}
              <Text style={styles.pricingUnit}>/yr</Text>
            </Text>
            <Text style={styles.pricingCaption}>
              {formatNaira(yearlyPerMonth)}/mo · Billed annually
            </Text>
          </Pressable>
        </View>

        <Button
          title={`Continue with ${plan.label}`}
          onPress={handleContinue}
          loading={isPending}
          disabled={isPending}
          style={styles.cta}
        />
        <Text style={styles.cancelNote}>
          Cancel anytime. Plans auto-renew until cancelled.
        </Text>
      </ScrollView>
    </FlowScreen>
  )
}

function Radio({ selected }: { selected: boolean }) {
  return (
    <View style={[styles.radio, selected && styles.radioSelected]}>
      {selected && <View style={styles.radioDot} />}
    </View>
  )
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  container: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  title: {
    textAlign: 'center',
    marginTop: 8,
  },
  subtitle: {
    textAlign: 'center',
    color: colors.light.textMuted,
    marginTop: 8,
    marginBottom: 20,
  },
  tabs: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 16,
    backgroundColor: colors.light.surface,
    marginBottom: 16,
  },
  tabWrapper: {
    flex: 1,
  },
  tab: {
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  tabSelected: {
    backgroundColor: colors.light.neutral.white,
  },
  tabLabel: {
    fontSize: 14,
    color: colors.light.textMuted,
  },
  tabLabelSelected: {
    color: colors.light.text,
    fontWeight: '600',
  },
  recommendedBadge: {
    position: 'absolute',
    top: -10,
    alignSelf: 'center',
    zIndex: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: colors.light.primary[100],
  },
  recommendedText: {
    fontSize: 10,
    color: colors.light.primary[500],
  },
  card: {
    padding: 20,
    borderRadius: 20,
    backgroundColor: colors.light.surface,
    marginBottom: 16,
  },
  planName: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.light.text,
  },
  benefitsTitle: {
    color: colors.light.textSoft,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.light.border,
    marginVertical: 14,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  benefitIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: colors.light.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  benefitText: {
    flex: 1,
    fontSize: 15,
    color: colors.light.text,
  },
  pricingRow: {
    flexDirection: 'row',
    gap: 12,
  },
  pricing: {
    flex: 1,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.light.border,
    backgroundColor: colors.light.surface,
    gap: 4,
  },
  pricingSelected: {
    borderColor: colors.light.primary[500],
  },
  pricingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pricingLabel: {
    color: colors.light.textMuted,
  },
  pricingPrice: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.light.text,
  },
  pricingUnit: {
    fontSize: 13,
    fontWeight: '400',
    color: colors.light.textMuted,
  },
  pricingCaption: {
    fontSize: 12,
    color: colors.light.textMuted,
  },
  saveBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: colors.light.semantic.success + '22',
  },
  saveText: {
    fontSize: 11,
    color: colors.light.semantic.success,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.light.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: colors.light.primary[500],
  },
  radioDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.light.primary[500],
  },
  cta: {
    marginTop: 20,
  },
  cancelNote: {
    textAlign: 'center',
    color: colors.light.textSoft,
    fontSize: 12,
    marginTop: 10,
  },
})
