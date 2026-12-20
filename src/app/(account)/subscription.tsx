import { Icon } from '@/components/ui/Icon'
import { useTheme } from '@/hooks/use-theme'
import { LinearGradient } from 'expo-linear-gradient'
import { useRouter } from 'expo-router'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import {
  formatNaira,
  formatPlanDate,
  useCurrentPlan,
} from '@/components/account'
import { Button } from '@/components/ui/Button'
import { Text } from '@/components/ui/Text'
import { useBillingStore } from '@/store'
import { colors } from '@/theme/colors'
import { shadows } from '@/theme/shadows'

export default function SubscriptionScreen() {
  const theme = useTheme()
  const router = useRouter()
  const status = useBillingStore((s) => s.status)
  const cancelAtPeriodEnd = useBillingStore((s) => s.cancelAtPeriodEnd)
  const pausedUntil = useBillingStore((s) => s.pausedUntil)
  const resumeSubscription = useBillingStore((s) => s.resumeSubscription)
  const { plan: currentPlan } = useCurrentPlan()

  const isPaused = status === 'paused'
  console.log({ currentPlan })

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: theme.bgAlt },
        { backgroundColor: theme.bgAlt },
      ]}
      edges={['top', 'bottom']}
    >
      <View style={styles.header}>
        <Pressable
          style={[
            styles.iconButton,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
          onPress={() => router.back()}
        >
          <Icon name="chevron.left" size={18} tintColor={theme.text} />
        </Pressable>
        <Text variant="h3" style={styles.headerTitle}>
          Subscription
        </Text>
        <Pressable
          style={[
            styles.iconButton,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
          onPress={() => router.push('/(account)/manage-subscriptions')}
        >
          <Icon name="ellipsis" size={18} tintColor={theme.text} />
        </Pressable>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={[
            colors.light.primary[900],
            colors.light.secondary[700],
            colors.light.primary[500],
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.planCard}
        >
          <View style={styles.planTopRow}>
            <View>
              <Text style={styles.planEyebrow}>CURRENT PLAN</Text>
              <Text style={styles.planName}>
                {currentPlan?.name ?? 'No plan'}
              </Text>
            </View>
            <View style={styles.planPriceWrap}>
              <Text style={styles.planPrice}>
                {formatNaira(currentPlan?.monthlyPrice ?? 0)}
              </Text>
              <Text style={styles.planPriceUnit}>/month</Text>
            </View>
          </View>

          <View style={styles.planDivider} />

          <View style={styles.planBottomRow}>
            <Text style={styles.planRenewal}>
              {isPaused && pausedUntil
                ? `Paused • resumes ${formatPlanDate(pausedUntil)}`
                : `${cancelAtPeriodEnd ? 'Cancels' : 'Next renewal'} • ${currentPlan ? formatPlanDate(currentPlan.renewalDate) : '—'}`}
            </Text>
            <Pressable
              style={[styles.renewButton, { backgroundColor: theme.surface }]}
              onPress={
                isPaused
                  ? resumeSubscription
                  : () => router.push('/(account)/change-plan')
              }
              disabled={!isPaused && cancelAtPeriodEnd}
            >
              <Text style={styles.renewButtonText}>
                {isPaused ? 'Resume' : 'Renew'}
              </Text>
            </Pressable>
          </View>
        </LinearGradient>

        <Text variant="label" style={styles.sectionLabel}>
          Included features
        </Text>
        <View style={styles.featureList}>
          {(currentPlan?.features ?? []).map((feature) => (
            <View
              key={feature}
              style={[
                styles.featureRow,
                { backgroundColor: theme.surfaceAlt },
                { backgroundColor: theme.surfaceAlt },
              ]}
            >
              <View
                style={[
                  styles.featureCheck,
                  { backgroundColor: theme.successSoft },
                ]}
              >
                <Icon
                  name="checkmark"
                  size={11}
                  tintColor={theme.success}
                  weight="bold"
                />
              </View>
              <Text style={[styles.featureText, { color: theme.text }]}>
                {feature}
              </Text>
            </View>
          ))}
        </View>

        <Pressable onPress={() => router.push('/(account)/change-plan')}>
          <LinearGradient
            colors={['#F6A93B', '#E8752C']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.upgradeButton}
          >
            <Text style={styles.upgradeButtonText}>✨ Change Plan</Text>
          </LinearGradient>
        </Pressable>

        <Button
          title="Manage Billing"
          variant="outline"
          onPress={() => router.push('/(account)/billing')}
          style={styles.manageButton}
        />
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  planCard: {
    borderRadius: 24,
    padding: 22,
    ...shadows.lg,
  },
  planTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  planEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    color: 'rgba(255,255,255,0.6)',
    marginBottom: 6,
  },
  planName: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.light.neutral.white,
  },
  planPriceWrap: {
    alignItems: 'flex-end',
  },
  planPrice: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.light.neutral.white,
  },
  planPriceUnit: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.6)',
  },
  planDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.15)',
    marginVertical: 18,
  },
  planBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  planRenewal: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.75)',
    flex: 1,
  },
  renewButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
  },
  renewButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.light.primary[600],
  },
  sectionLabel: {
    marginTop: 28,
    marginBottom: 12,
  },
  featureList: {
    gap: 10,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 999,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  featureCheck: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: {
    fontSize: 14,
    flex: 1,
  },
  upgradeButton: {
    marginTop: 28,
    borderRadius: 999,
    paddingVertical: 16,
    alignItems: 'center',
    ...shadows.sm,
  },
  upgradeButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.light.neutral.white,
  },
  manageButton: {
    marginTop: 12,
    borderRadius: 999,
  },
})
