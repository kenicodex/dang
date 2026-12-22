import { useLocalSearchParams, useRouter } from 'expo-router'
import { useTheme } from '@/hooks/use-theme'
import { Icon } from '@/components/ui/Icon'
import { Pressable, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'

import { Text } from '@/components/ui/Text'
import { Button } from '@/components/ui/Button'
import {
  formatNaira,
  formatPlanDate,
  useCurrentPlan,
} from '@/components/account'
import { useAuthStore } from '@/store'
import { colors } from '@/theme/colors'

export default function ChangePlanSuccessScreen() {
  const theme = useTheme()
  const router = useRouter()
  const user = useAuthStore((s) => s.user)
  const { plan: currentPlan } = useCurrentPlan()
  const { planLabel, amount, cycle, methodLabel } = useLocalSearchParams<{
    planLabel: string
    amount: string
    cycle: string
    methodLabel: string
  }>()

  const isRenewal = planLabel === currentPlan?.name

  // Change-plan is replaced by this screen, so going back lands on the screen the user started from.
  const goBackOrSubscription = () => {
    if (router.canGoBack()) router.back()
    else router.replace('/(account)/subscription')
  }

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: theme.bgAlt },
        { backgroundColor: theme.bgAlt },
      ]}
      edges={['top', 'bottom']}
    >
      <Pressable
        style={[
          styles.backButton,
          { backgroundColor: theme.surface },
          { backgroundColor: theme.surface },
        ]}
        onPress={goBackOrSubscription}
      >
        <Icon name="chevron.left" size={18} tintColor={theme.text} />
      </Pressable>

      <View style={styles.content}>
        <View style={styles.illustration}>
          <View style={[styles.dot, styles.dotTopLeft]} />
          <View style={[styles.dot, styles.dotBottomRight]} />
          <Icon
            name="plus"
            size={12}
            tintColor={colors.light.primary[300]}
            style={styles.crossTopRight}
          />
          <Icon
            name="plus"
            size={10}
            tintColor={colors.light.primary[300]}
            style={styles.crossBottomLeft}
          />

          <View style={styles.badge}>
            <Icon
              name="checkmark"
              size={36}
              tintColor={colors.light.primary[600]}
              weight="bold"
            />
          </View>
        </View>

        <Text variant="h2" style={styles.title}>
          {isRenewal ? 'Plan renewed!' : 'Plan changed!'}
        </Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>
          Billing confirmed via {methodLabel}.{' '}
          <Text style={[styles.subtitleStrong, { color: theme.textAlt }]}>
            Next renewal:{' '}
            {currentPlan ? formatPlanDate(currentPlan.renewalDate) : '—'}.
          </Text>
        </Text>

        <View style={[styles.receiptCard, { backgroundColor: theme.surface }]}>
          <Text style={[styles.receiptText, { color: theme.textAlt }]}>
            Receipt sent to{' '}
            <Text style={[styles.receiptEmail, { color: theme.text }]}>
              {user?.email}
            </Text>
          </Text>
        </View>

        {!!amount && (
          <Text style={[styles.amountText, { color: theme.textSoft }]}>
            {planLabel} · {formatNaira(Number(amount))}/
            {cycle === 'yearly' ? 'yr' : 'mo'}
          </Text>
        )}
      </View>

      <View style={styles.footer}>
        <LinearGradient
          colors={[colors.light.primary[500], colors.light.primary[700]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.doneGradient}
        >
          <Button
            title="Done"
            onPress={() =>
              // A new plan asks why the user upgraded. A renewal returns to the screen the user came from
              // (Subscription or a community prompt); change-plan was replaced, so it is never reached.
              isRenewal
                ? goBackOrSubscription()
                : router.replace({
                    pathname: '/(account)/change-plan-reason',
                    params: { planLabel },
                  })
            }
            style={styles.doneButton}
            // The gradient behind it is always purple, so the label stays white in both modes.
            textStyle={{ color: colors.light.neutral.white }}
          />
        </LinearGradient>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginLeft: 20,
    marginTop: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  illustration: {
    width: 180,
    height: 180,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  badge: {
    width: 120,
    height: 120,
    borderRadius: 60,
    // Translucent tint so the badge reads on both light and dark backgrounds.
    backgroundColor: 'rgba(102,96,224,0.18)',
    borderWidth: 2,
    borderColor: colors.light.primary[300],
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.light.primary[200],
  },
  dotTopLeft: {
    top: 12,
    left: 20,
  },
  dotBottomRight: {
    bottom: 20,
    right: 10,
  },
  crossTopRight: {
    position: 'absolute',
    top: 20,
    right: 16,
  },
  crossBottomLeft: {
    position: 'absolute',
    bottom: 30,
    left: 8,
  },
  title: {
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 20,
  },
  subtitleStrong: {
    fontWeight: '700',
  },
  receiptCard: {
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  receiptText: {
    fontSize: 13,
  },
  receiptEmail: {
    fontWeight: '700',
  },
  amountText: {
    marginTop: 16,
    fontSize: 13,
  },
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  doneGradient: {
    borderRadius: 999,
  },
  doneButton: {
    backgroundColor: 'transparent',
    borderRadius: 999,
  },
})
