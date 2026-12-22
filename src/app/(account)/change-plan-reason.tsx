import { useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'
import { useUIStore } from '@/store/useUIStore'
import { colors } from '@/theme/colors'

const REASONS = [
  'More prayer and community features',
  'Access to live rooms and events',
  'Better challenges and leaderboards',
  'Support for my group or business',
  'Other',
]

// Shown after a successful plan upgrade. It cannot be skipped: the user must pick a reason.
export default function ChangePlanReasonScreen() {
  const theme = useTheme()
  const router = useRouter()
  const showToast = useUIStore((s) => s.showToast)
  const { planLabel } = useLocalSearchParams<{ planLabel: string }>()
  const [reason, setReason] = useState<string | null>(null)

  // Replace (not push) so the flow never returns to the change-plan or success screens.
  const finish = () => {
    if (reason) showToast('Thanks for telling us why you upgraded.', 'success')
    router.replace('/(account)/subscription')
  }

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.bgAlt }]}
      edges={['top', 'bottom']}
    >
      <View style={styles.header}>
        <Pressable
          style={[styles.backButton, { backgroundColor: theme.surface }]}
          onPress={() => router.replace('/(account)/subscription')}
          hitSlop={8}
        >
          <Icon name="chevron.left" size={18} tintColor={theme.text} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text variant="h2" style={styles.title}>
          Why did you upgrade?
        </Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>
          {planLabel
            ? `Tell us what made you choose ${planLabel}.`
            : 'Tell us what made you choose this plan.'}
        </Text>

        <View style={[styles.card, { backgroundColor: theme.surface }]}>
          {REASONS.map((item) => {
            const selected = reason === item
            return (
              <Pressable
                key={item}
                style={styles.radioRow}
                onPress={() => setReason(item)}
              >
                <View
                  style={[
                    styles.radioOuter,
                    { borderColor: theme.border },
                    selected && styles.radioOuterSelected,
                  ]}
                >
                  {selected && <View style={styles.radioInner} />}
                </View>
                <Text style={[styles.radioLabel, { color: theme.textAlt }]}>
                  {item}
                </Text>
              </Pressable>
            )
          })}
        </View>

        <Button
          title="Continue"
          size="lg"
          disabled={!reason}
          style={styles.cta}
          onPress={finish}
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
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
  },
  title: {
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 20,
  },
  card: {
    borderRadius: 20,
    padding: 18,
    gap: 16,
  },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterSelected: {
    borderColor: colors.light.primary[500],
  },
  radioInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.light.primary[500],
  },
  radioLabel: {
    flex: 1,
    fontSize: 14,
  },
  cta: {
    borderRadius: 999,
    marginTop: 24,
  },
})
