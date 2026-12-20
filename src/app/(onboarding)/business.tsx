import { useState } from 'react'
import { useTheme } from '@/hooks/use-theme'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'

import { FlowScreen } from '@/components/flow/FlowScreen'
import { FooterNote } from '@/components/flow/FooterNote'
import { NextFab } from '@/components/flow/NextFab'
import { StepHeader } from '@/components/flow/StepHeader'
import { Text } from '@/components/ui/Text'
import { colors } from '@/theme/colors'

type BusinessChoice = 'yes' | 'not_yet'

const OPTIONS: {
  key: BusinessChoice
  emoji: string
  title: string
  description: string
}[] = [
  {
    key: 'yes',
    emoji: '🏪',
    title: 'Yes, I run a business',
    description:
      "You'll get a business card and show up in the community directory",
  },
  {
    key: 'not_yet',
    emoji: '🌱',
    title: 'Not right now',
    description: 'You can switch this on any time from your profile',
  },
]

export default function BusinessStepScreen() {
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
  }>()
  const [choice, setChoice] = useState<BusinessChoice | null>(null)

  return (
    <FlowScreen>
      <StepHeader onBack={() => router.back()} progress={5 / 5} />

      <View style={styles.container}>
        <Text style={styles.emoji}>🪧</Text>
        <Text variant="h2">Do you run a business?</Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>
          If you do, we&rsquo;ll set you up with a DANG business card your
          sisters can save and share.
        </Text>

        <View style={styles.options}>
          {OPTIONS.map((option) => {
            const selected = choice === option.key
            return (
              <Pressable
                key={option.key}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => setChoice(option.key)}
                style={[
                  [styles.card, { borderColor: theme.border }],
                  { backgroundColor: theme.surface },
                  selected && styles.cardSelected,
                ]}
              >
                <View
                  style={[styles.iconBox, { backgroundColor: theme.surface }]}
                >
                  <Text style={styles.optionEmoji}>{option.emoji}</Text>
                </View>
                <View style={styles.cardText}>
                  <Text style={[styles.cardTitle, { color: theme.text }]}>
                    {option.title}
                  </Text>
                  <Text
                    style={[styles.cardDescription, { color: theme.textMuted }]}
                  >
                    {option.description}
                  </Text>
                </View>
                <View
                  style={[
                    [styles.radio, { borderColor: theme.border }],
                    selected && styles.radioSelected,
                  ]}
                >
                  {selected && <View style={styles.radioDot} />}
                </View>
              </Pressable>
            )
          })}
        </View>
      </View>

      <View style={styles.footer}>
        <FooterNote icon="pencil">
          You can change this later in your profile
        </FooterNote>
        <View style={styles.fabRow}>
          <NextFab
            disabled={!choice}
            onPress={() =>
              router.push({
                pathname: '/(onboarding)/plan',
                params: { ...params, runsBusiness: choice ?? undefined },
              })
            }
          />
        </View>
      </View>
    </FlowScreen>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  emoji: {
    fontSize: 36,
    lineHeight: 44,
    marginBottom: 12,
  },
  subtitle: {
    marginTop: 8,
    marginBottom: 28,
  },
  options: {
    gap: 14,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1.5,
  },
  cardSelected: {
    borderColor: colors.light.primary[500],
    // Translucent tint so the selected card reads in both light and dark mode.
    backgroundColor: 'rgba(102,96,224,0.18)',
  },
  iconBox: {
    width: 56,
    height: 56,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionEmoji: {
    fontSize: 26,
  },
  cardText: {
    flex: 1,
    gap: 4,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  cardDescription: {
    fontSize: 13,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: colors.light.primary[500],
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.light.primary[500],
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  fabRow: {
    alignItems: 'flex-end',
    marginTop: 16,
  },
})
