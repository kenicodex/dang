import { useMemo, useRef, useState } from 'react'
import { useTheme } from '@/hooks/use-theme'
import { useLocalSearchParams, useRouter } from 'expo-router'
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native'

import { FlowScreen } from '@/components/flow/FlowScreen'
import { StepHeader } from '@/components/flow/StepHeader'
import { Icon } from '@/components/ui/Icon'
import { Text } from '@/components/ui/Text'
import { Button } from '@/components/ui/Button'
import { LoadingState } from '@/components/ui/ContentState'
import { ApiError } from '@/api/client'
import { useRegisterMutation } from '@/api/hooks/auth.hooks'
import {
  useChangePlan,
  useSubscriptionTiers,
} from '@/api/hooks/subscriptions.hooks'
import { toPlanTier } from '@/components/account/billing.data'
import { useUpdateProfileMutation } from '@/api/hooks/users.hooks'
import { uploadsApi } from '@/api/services/uploads.service'
import type { MembershipPlan } from '@/types/subscriptions'
import { usePaystack } from 'react-native-paystack-webview'
import { resetTo } from '@/lib/navigation'
import { useUIStore } from '@/store/useUIStore'
import { colors } from '@/theme/colors'
import { useBlockBackWhile } from '@/hooks/useBlockBackWhile'

/** Version of the terms shown to the user at sign-up. Bump when the terms change. */
const TERMS_VERSION = '2026-12'

type BillingCycle = 'monthly' | 'yearly'

/** A plan-picker option built from GET /payments/tiers. */
interface Plan {
  key: string
  label: string
  recommended: boolean
  monthly: number
  yearly: number
  currency: string
  benefits: string[]
}

function toPlan(plan: MembershipPlan): Plan {
  const option = toPlanTier(plan)
  return {
    key: option.key,
    label: option.label,
    recommended: !!option.recommended,
    monthly: option.monthly,
    yearly: option.annual ?? option.monthly * 12,
    currency: option.currency,
    benefits: option.features,
  }
}

function formatMoney(amount: number, currency: string) {
  if (currency === 'NGN') return `₦${amount.toLocaleString('en-US')}`
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(
    amount,
  )
}

export default function PlanStepScreen() {
  const theme = useTheme()
  const router = useRouter()
  const params = useLocalSearchParams<{
    firstName?: string
    lastName?: string
    handle?: string
    email?: string
    password?: string
    phone?: string
    industry?: string
    country?: string
    city?: string
    photoUri?: string
  }>()
  const { mutateAsync: register, isPending } = useRegisterMutation()
  const { mutateAsync: updateProfile } = useUpdateProfileMutation()
  const { mutateAsync: startPlan } = useChangePlan()
  const [paying, setPaying] = useState(false)
  // Busy from the moment sign-up starts until the account and payment are done.
  const busy = isPending || paying
  useBlockBackWhile(busy)
  const { popup } = usePaystack()
  // Set once the account exists, so a retry after a closed checkout does not register again.
  const accountCreated = useRef(false)
  const showToast = useUIStore((s) => s.showToast)
  const {
    data: tiers = [],
    isPending: tiersPending,
    isError: tiersError,
    refetch: refetchTiers,
  } = useSubscriptionTiers()
  const plans = useMemo(
    () =>
      tiers
        .filter((plan) => plan.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map(toPlan)
        // Free plans have no price, so they are not offered for payment.
        .filter((plan) => plan.monthly > 0 || plan.yearly > 0),
    [tiers],
  )
  const [planKey, setPlanKey] = useState<string | null>(null)
  const [cycle, setCycle] = useState<BillingCycle>('yearly')

  const selectedKey =
    planKey ?? plans.find((p) => p.recommended)?.key ?? plans[0]?.key
  const plan = plans.find((p) => p.key === selectedKey)
  const yearlyTotal = plan?.yearly ?? 0
  const yearlyPerMonth = Math.round(yearlyTotal / 12)

  /**
   * Starts the subscription for the chosen plan and opens the in-app checkout.
   * Sign-up is already done, so a cancelled or failed payment does not block it.
   */
  const payForPlan = async (): Promise<boolean> => {
    if (!plan || !params.email) return false
    try {
      const session = await startPlan({
        planId: plan.key,
        billingCycle: cycle === 'yearly' ? 'ANNUAL' : 'MONTHLY',
      })
      // No reference means no payment is due (for example a credit covers it).
      if (!session?.reference) return true
      const amount = cycle === 'yearly' ? plan.yearly : plan.monthly
      const paid = await new Promise<boolean>((resolve) => {
        popup.checkout({
          email: params.email!,
          // Plan prices are in naira. The Paystack library converts to kobo itself.
          amount: Math.round(amount),
          reference: session.reference!,
          onSuccess: () => resolve(true),
          onCancel: () => resolve(false),
          onError: () => resolve(false),
        })
      })
      if (!paid) {
        showToast(
          'Payment not completed. You can subscribe later from your profile.',
          'info',
        )
      }
      return paid
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : 'Could not start your subscription. You can subscribe later.',
        'error',
      )
      return false
    }
  }

  /**
   * withPayment: pay for the chosen plan, then send the OTP code step.
   * Otherwise (limited free trial): no payment, and no OTP code is sent.
   */
  const handleContinue = async (withPayment: boolean) => {
    if (!plan) return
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
      if (!accountCreated.current) {
        await register({
          email,
          password,
          // The API stores displayName as given, so send the full name, not the handle.
          displayName: `${firstName} ${lastName}`.trim(),
          firstName,
          lastName,
          termsVersion: TERMS_VERSION,
          phone: params.phone,
          industry: params.industry,
          city: params.city,
          country: params.country,
        })
        accountCreated.current = true
        if (params.photoUri) {
          // Register signs the user in, so the photo can go through the upload service now.
          // A failed photo does not block sign-up; the user can add it from Edit Profile.
          try {
            const uploaded = await uploadsApi.uploadImage(
              params.photoUri,
              'AVATAR',
            )
            await updateProfile({ avatarUploadId: uploaded.uploadId })
          } catch {
            showToast(
              'Your photo could not be saved. Add it from Edit Profile.',
              'info',
            )
          }
        }
      }

      if (!withPayment) {
        // Trial users have no payment step, but still verify their email.
        resetTo({
          pathname: '/(auth)/verify-email-code',
          params: { firstName, plan: 'Free trial' },
        })
        return
      }
      setPaying(true)
      const paid = await payForPlan().finally(() => setPaying(false))
      if (!paid) {
        // Closed or failed checkout: stay on the plan screen so the user can try again.
        return
      }
      // Payment completed: only now send the user to the OTP code step.
      resetTo({
        pathname: '/(auth)/verify-email-code',
        params: { firstName, plan: plan.label },
      })
    } catch (err) {
      // The API rejects an email that already has an account.
      const emailTaken =
        err instanceof ApiError &&
        (err.status === 409 || /already exist/i.test(err.message))
      const message = emailTaken
        ? 'This email already has an account. Sign in instead, or use another email.'
        : err instanceof ApiError
          ? err.message
          : 'Could not create your account. Please try again.'
      showToast(message, 'error')
    }
  }

  if (tiersPending) {
    return (
      <FlowScreen>
        <StepHeader onBack={() => router.back()} />
        <LoadingState variant="card" count={2} />
      </FlowScreen>
    )
  }

  if (!plan) {
    return (
      <FlowScreen>
        <StepHeader onBack={() => router.back()} />
        <View style={styles.container}>
          <Text variant="h2">Plans aren&apos;t available right now</Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            {tiersError
              ? 'Check your connection and try again.'
              : 'Please check back shortly.'}
          </Text>
          <Button title="Try again" onPress={() => void refetchTiers()} />
        </View>
      </FlowScreen>
    )
  }

  return (
    <FlowScreen>
      <StepHeader onBack={() => router.back()} />

      {busy && (
        <View style={[styles.busy, { backgroundColor: theme.overlay }]}>
          <ActivityIndicator size="large" color={colors.light.primary[500]} />
        </View>
      )}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.container, styles.containerFill]}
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
          style={[
            styles.tabs,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
        >
          {plans.map((option) => {
            const key = option.key
            const selected = key === selectedKey
            return (
              <View key={key} style={styles.tabWrapper}>
                {option.recommended && (
                  <View style={styles.recommendedBadge}>
                    <Text style={styles.recommendedText}>recommended</Text>
                  </View>
                )}
                <Pressable
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  onPress={() => setPlanKey(key)}
                  style={[
                    styles.tab,
                    selected && [
                      styles.tabSelected,
                      { backgroundColor: theme.surface },
                    ],
                  ]}
                >
                  <Text
                    style={[
                      [styles.tabLabel, { color: theme.textMuted }],
                      selected && [
                        styles.tabLabelSelected,
                        { color: theme.text },
                      ],
                      { textAlign: 'center' },
                    ]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              </View>
            )
          })}
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
        >
          <Text style={[styles.planName, { color: theme.text }]}>
            {plan.label}
          </Text>
          <Text style={[styles.benefitsTitle, { color: theme.textSoft }]}>
            Benefits
          </Text>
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
              <Text style={[styles.benefitText, { color: theme.text }]}>
                {benefit}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.pricingRow}>
          <Pressable
            onPress={() => setCycle('monthly')}
            style={[
              [
                styles.pricing,
                { borderColor: theme.border, backgroundColor: theme.surface },
              ],
              cycle === 'monthly' && styles.pricingSelected,
            ]}
          >
            <View style={styles.pricingHeader}>
              <Text style={[styles.pricingLabel, { color: theme.textMuted }]}>
                Monthly
              </Text>
              <Radio selected={cycle === 'monthly'} />
            </View>
            <Text style={[styles.pricingPrice, { color: theme.text }]}>
              {formatMoney(plan.monthly, plan?.currency ?? 'NGN')}
              <Text style={[styles.pricingUnit, { color: theme.textMuted }]}>
                /mo
              </Text>
            </Text>
            <Text style={[styles.pricingCaption, { color: theme.textMuted }]}>
              Billed monthly
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setCycle('yearly')}
            style={[
              [
                styles.pricing,
                { borderColor: theme.border, backgroundColor: theme.surface },
              ],
              cycle === 'yearly' && styles.pricingSelected,
            ]}
          >
            <View style={styles.pricingHeader}>
              <View style={styles.saveBadge}>
                <Text style={[styles.saveText, { color: theme.success }]}>
                  Save 20%
                </Text>
              </View>
              <Radio selected={cycle === 'yearly'} />
            </View>
            <Text style={[styles.pricingPrice, { color: theme.text }]}>
              {formatMoney(yearlyTotal, plan?.currency ?? 'NGN')}
              <Text style={[styles.pricingUnit, { color: theme.textMuted }]}>
                /yr
              </Text>
            </Text>
            <Text style={[styles.pricingCaption, { color: theme.textMuted }]}>
              {formatMoney(yearlyPerMonth, plan?.currency ?? 'NGN')}/mo · Billed
              annually
            </Text>
          </Pressable>
        </View>

        {/* Pushed to the bottom so the actions sit under the plan, not in a gap. */}
        <View style={styles.actions}>
          <Button
            title={`Continue with ${plan.label}`}
            onPress={() => handleContinue(true)}
            loading={isPending}
            disabled={isPending}
            style={styles.cta}
          />
          <Button
            title="Continue with limited free trial"
            variant="outline"
            onPress={() => handleContinue(false)}
            loading={isPending}
            disabled={isPending}
            style={styles.trial}
          />
          <Text style={[styles.cancelNote, { color: theme.textSoft }]}>
            Cancel anytime. Plans auto-renew until cancelled.
          </Text>
        </View>
      </ScrollView>
    </FlowScreen>
  )
}

function Radio({ selected }: { selected: boolean }) {
  const theme = useTheme()
  return (
    <View
      style={[
        [styles.radio, { borderColor: theme.border }],
        selected && styles.radioSelected,
      ]}
    >
      {selected && <View style={styles.radioDot} />}
    </View>
  )
}

const styles = StyleSheet.create({
  busy: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  scroll: {
    flex: 1,
  },
  container: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  containerFill: {
    flexGrow: 1,
  },
  actions: {
    marginTop: 'auto',
  },
  title: {
    textAlign: 'center',
    marginTop: 8,
  },
  subtitle: {
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 20,
  },
  tabs: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 16,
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
  tabSelected: {},
  tabLabel: {
    fontSize: 14,
  },
  tabLabelSelected: {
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
    marginBottom: 16,
  },
  planName: {
    fontSize: 22,
    fontWeight: '700',
  },
  benefitsTitle: {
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
  pricingLabel: {},
  pricingPrice: {
    fontSize: 22,
    fontWeight: '700',
  },
  pricingUnit: {
    fontSize: 13,
    fontWeight: '400',
  },
  pricingCaption: {
    fontSize: 12,
  },
  saveBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: colors.light.semantic.success + '22',
  },
  saveText: {
    fontSize: 11,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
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
  trial: {
    marginTop: 12,
  },
  cancelNote: {
    textAlign: 'center',
    fontSize: 12,
    marginTop: 10,
  },
})
