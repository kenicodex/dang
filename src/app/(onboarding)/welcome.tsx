import { comingSoon } from '@/components/ui/comingSoon'
import { useTheme } from '@/hooks/use-theme'
import { Icon } from '@/components/ui/Icon'
import { useLocalSearchParams } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'

import { FlowScreen } from '@/components/flow/FlowScreen'
import { StepHeader } from '@/components/flow/StepHeader'
import { Button } from '@/components/ui/Button'
import { Text } from '@/components/ui/Text'
import { useAuthStore } from '@/store/useAuthStore'
import { colors } from '@/theme/colors'
import { resetTo } from '@/lib/navigation'
import { useBlockBackWhile } from '@/hooks/useBlockBackWhile'

const NEXT_STEPS = [
  {
    key: 'space',
    emoji: '👥',
    title: 'Join first Space',
    subtitle: 'Pick a topic and say hello',
    recommended: true,
  },
  {
    key: 'friends',
    emoji: '🫖',
    title: 'Find friends near you',
    subtitle: 'See who shares your city and more',
  },
]

export default function WelcomeStepScreen() {
  const theme = useTheme()
  const params = useLocalSearchParams<{ firstName?: string; plan?: string }>()
  const user = useAuthStore((s) => s.user)

  // The first name comes from the sign-up form. The profile is the fallback.
  const firstName =
    params.firstName || user?.displayName?.split(' ')[0] || 'there'
  // "Dang Boss" becomes "DANG Boss Member".
  const membership = params.plan
    ? `DANG ${params.plan.replace(/^Dang\s+/i, '')} Member`
    : 'DANG Member'

  // Onboarding is finished and paid for: back must not return to the payment or verification steps.
  useBlockBackWhile(true)

  const goHome = () => resetTo('/(tabs)/home')

  return (
    <FlowScreen>
      <StepHeader
        rightSlot={
          <Pressable onPress={goHome}>
            <Text style={styles.skip}>Skip</Text>
          </Pressable>
        }
      />

      <View style={styles.container}>
        <Text style={styles.sparkles}>✨ 💜 🎉 ✨</Text>

        <View style={styles.avatarArea}>
          <View style={styles.avatarRing}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarInitial}>
                {firstName.charAt(0).toUpperCase()}
              </Text>
            </View>
          </View>
          <View
            style={[
              styles.verifiedBadge,
              { backgroundColor: theme.success, borderColor: theme.bg },
            ]}
          >
            <Icon
              name="checkmark"
              size={12}
              tintColor={colors.light.neutral.white}
              weight="bold"
            />
          </View>
        </View>

        <Text style={[styles.welcomeText, { color: theme.text }]}>
          welcome,
        </Text>
        <Text style={styles.welcomeName}>{firstName}</Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>
          You&rsquo;re officially in. Your sisters are waiting, and your first
          prayer is already live
        </Text>

        <View style={styles.membershipBadge}>
          <Text style={styles.membershipEmoji}>✨</Text>
          <Text style={styles.membershipText}>{membership}</Text>
        </View>

        <Text style={[styles.sectionLabel, { color: theme.textSoft }]}>
          START WITH ONE OF THESE
        </Text>

        <View style={styles.list}>
          {NEXT_STEPS.map((step) => (
            <Pressable
              key={step.key}
              style={[
                [styles.row, { borderColor: theme.border }],
                { backgroundColor: theme.surface },
                { backgroundColor: theme.surface },
              ]}
              accessibilityRole="button"
              onPress={() => comingSoon(step.title)}
            >
              <View style={styles.rowIcon}>
                <Text style={styles.rowEmoji}>{step.emoji}</Text>
              </View>
              <View style={styles.rowText}>
                <View style={styles.rowTitleLine}>
                  <Text style={[styles.rowTitle, { color: theme.text }]}>
                    {step.title}
                  </Text>
                  {step.recommended && (
                    <View style={styles.recommendedBadge}>
                      <Text
                        style={[
                          styles.recommendedText,
                          { color: theme.success },
                        ]}
                      >
                        recommended
                      </Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.rowSubtitle, { color: theme.textMuted }]}>
                  {step.subtitle}
                </Text>
              </View>
              <Icon name="chevron.right" size={16} tintColor={theme.textSoft} />
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.footer}>
        <Button title="Continue to home" size="lg" onPress={goHome} />
      </View>
    </FlowScreen>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 8,
  },
  skip: {
    color: colors.light.primary[500],
    fontWeight: '600',
  },
  sparkles: {
    fontSize: 18,
    marginBottom: 12,
  },
  avatarArea: {
    width: 120,
    height: 120,
    marginBottom: 16,
  },
  avatarRing: {
    flex: 1,
    borderRadius: 60,
    padding: 4,
    borderWidth: 2,
    borderColor: colors.light.primary[200],
  },
  avatarCircle: {
    flex: 1,
    borderRadius: 60,
    backgroundColor: '#C9A27E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: 40,
    color: colors.light.neutral.white,
  },
  verifiedBadge: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  welcomeText: {
    fontSize: 30,
    textAlign: 'center',
  },
  welcomeName: {
    fontSize: 34,
    fontWeight: '600',
    color: colors.light.primary[500],
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
    marginTop: 10,
    paddingHorizontal: 8,
  },
  membershipBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 18,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.light.primary[50],
  },
  membershipEmoji: {
    fontSize: 13,
  },
  membershipText: {
    color: colors.light.primary[500],
    fontWeight: '600',
  },
  sectionLabel: {
    alignSelf: 'flex-start',
    fontSize: 12,
    letterSpacing: 0.5,
    marginTop: 28,
    marginBottom: 10,
  },
  list: {
    alignSelf: 'stretch',
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
  },
  rowIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.light.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowEmoji: {
    fontSize: 20,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowTitleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  recommendedBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
    backgroundColor: colors.light.semantic.success + '22',
  },
  recommendedText: {
    fontSize: 10,
  },
  rowSubtitle: {
    fontSize: 13,
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
})
