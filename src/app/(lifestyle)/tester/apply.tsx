import { useState } from 'react'
import { useTheme } from '@/hooks/use-theme'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Icon } from '@/components/ui/Icon'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Text } from '@/components/ui/Text'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Sheet } from '@/components/ui/Sheet'
import {
  SKIN_TYPES,
  TESTER_INTERESTS,
} from '@/components/commerce/lifestyle.data'
import { useApplyToTest } from '@/api/hooks/perks.hooks'
import { useUIStore } from '@/store'
import { colors } from '@/theme/colors'

function toggle(list: string[], value: string) {
  return list.includes(value)
    ? list.filter((v) => v !== value)
    : [...list, value]
}

export default function BecomeATesterScreen() {
  const theme = useTheme()
  const router = useRouter()
  const { dropId } = useLocalSearchParams<{ dropId?: string }>()
  const applyToTest = useApplyToTest()
  const showToast = useUIStore((s) => s.showToast)

  const resolvedDropId = dropId ?? ''
  const [interests, setInterests] = useState<string[]>([])
  const [skinType, setSkinType] = useState('')
  const [address, setAddress] = useState('')
  const [motivation, setMotivation] = useState('')
  const [skinTypeSheetVisible, setSkinTypeSheetVisible] = useState(false)

  const canSubmit =
    interests.length > 0 &&
    !!skinType &&
    address.trim().length >= 5 &&
    motivation.trim().length >= 10 &&
    !!resolvedDropId

  const submit = () => {
    if (!canSubmit || applyToTest.isPending) return
    applyToTest.mutate(
      {
        dropId: resolvedDropId,
        interests,
        skinType,
        deliveryAddress: address.trim(),
        motivation: motivation.trim(),
      },
      {
        onSuccess: () => {
          router.replace(
            `/(lifestyle)/tester/pending?dropId=${resolvedDropId}` as any,
          )
        },
        onError: (error) =>
          showToast(
            error instanceof Error && error.message
              ? error.message
              : 'Could not submit your application. Try again.',
            'error',
          ),
      },
    )
  }

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: theme.bg },
        { backgroundColor: theme.bg },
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
          Become a Tester
        </Text>
        <View
          style={[
            styles.iconButton,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
        />
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.introCard}>
          <Text style={styles.introTitle}>
            Try it first.{'\n'}Tell us the truth. 🧪
          </Text>
          <Text style={styles.introText}>
            Selected testers get Dang Lifestyle products free, then share honest
            feedback right here.
          </Text>
        </View>

        <Text style={[styles.label, { color: theme.text }]}>
          What are you into?
        </Text>
        <View style={styles.chipRow}>
          {TESTER_INTERESTS.map((interest) => {
            const active = interests.includes(interest)
            return (
              <Pressable
                key={interest}
                style={[
                  [styles.chip, { borderColor: theme.border }],
                  { backgroundColor: theme.surface },
                  active && styles.chipActive,
                ]}
                onPress={() => setInterests((prev) => toggle(prev, interest))}
              >
                <Text
                  style={[
                    [styles.chipText, { color: theme.textAlt }],
                    active && styles.chipTextActive,
                  ]}
                >
                  {interest}
                </Text>
              </Pressable>
            )
          })}
        </View>

        <Text style={[styles.label, { color: theme.text }]}>Skin type</Text>
        <Pressable
          style={[
            [styles.selectField, { borderColor: theme.border }],
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
          onPress={() => setSkinTypeSheetVisible(true)}
        >
          <Text
            style={
              skinType
                ? [styles.selectValue, { color: theme.text }]
                : [styles.selectPlaceholder, { color: theme.textSoft }]
            }
          >
            {skinType || 'select your skin type'}
          </Text>
          <Icon name="chevron.down" size={14} tintColor={theme.textSoft} />
        </Pressable>

        <Text style={[styles.label, { color: theme.text }]}>
          Delivery address
        </Text>
        <Input
          value={address}
          onChangeText={setAddress}
          placeholder="where should we send products?"
          multiline
        />

        <Text style={[styles.label, { color: theme.text }]}>
          Why do you want to test?
        </Text>
        <Input
          value={motivation}
          onChangeText={setMotivation}
          placeholder="Tell us a little about you (at least 10 characters)"
          multiline
        />
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title="Submit application"
          disabled={!canSubmit || applyToTest.isPending}
          onPress={submit}
          style={styles.submitButton}
        />
      </View>

      <Sheet
        visible={skinTypeSheetVisible}
        onClose={() => setSkinTypeSheetVisible(false)}
        title="Skin type"
      >
        {SKIN_TYPES.map((type) => {
          const selected = skinType === type
          return (
            <Pressable
              key={type}
              style={styles.skinTypeRow}
              onPress={() => {
                setSkinType(type)
                setSkinTypeSheetVisible(false)
              }}
            >
              <Text style={[styles.skinTypeRowText, { color: theme.text }]}>
                {type}
              </Text>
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
      </Sheet>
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
    paddingBottom: 24,
    gap: 20,
  },
  introCard: {
    backgroundColor: colors.light.primary[50],
    borderWidth: 1,
    borderColor: colors.light.primary[100],
    borderRadius: 20,
    padding: 20,
  },
  introTitle: {
    fontSize: 20,
    fontWeight: '800',
    lineHeight: 26,
    color: colors.light.primary[700],
    marginBottom: 10,
  },
  introText: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.light.primary[600],
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: -8,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1.5,
  },
  chipActive: {
    borderColor: colors.light.primary[500],
    backgroundColor: colors.light.primary[50],
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
  },
  chipTextActive: {
    color: colors.light.primary[600],
  },
  selectField: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  selectValue: {
    fontSize: 16,
  },
  selectPlaceholder: {
    fontSize: 16,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 8,
  },
  submitButton: {
    borderRadius: 999,
    backgroundColor: colors.light.primary[500],
  },
  skinTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  skinTypeRowText: {
    fontSize: 16,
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
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.light.primary[500],
  },
})
