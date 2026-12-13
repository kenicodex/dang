import { useState } from 'react'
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
        <Text style={styles.subtitle}>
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
                style={[styles.card, selected && styles.cardSelected]}
              >
                <View style={styles.iconBox}>
                  <Text style={styles.optionEmoji}>{option.emoji}</Text>
                </View>
                <View style={styles.cardText}>
                  <Text style={styles.cardTitle}>{option.title}</Text>
                  <Text style={styles.cardDescription}>
                    {option.description}
                  </Text>
                </View>
                <View style={[styles.radio, selected && styles.radioSelected]}>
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
    color: colors.light.textMuted,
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
    backgroundColor: colors.light.surface,
    borderWidth: 1.5,
    borderColor: colors.light.border,
  },
  cardSelected: {
    borderColor: colors.light.primary[500],
    backgroundColor: colors.light.primary[50],
  },
  iconBox: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: colors.light.neutral.white,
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
    color: colors.light.text,
  },
  cardDescription: {
    fontSize: 13,
    color: colors.light.textMuted,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: colors.light.border,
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
