import { useState } from 'react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { StyleSheet, TextInput, View } from 'react-native'

import { FlowScreen } from '@/components/flow/FlowScreen'
import { NextFab } from '@/components/flow/NextFab'
import { StepHeader } from '@/components/flow/StepHeader'
import { Text } from '@/components/ui/Text'
import { colors } from '@/theme/colors'

const HANDLE_PATTERN = /^[a-z0-9_]{3,20}$/

/** Lowercases the handle and drops a leading "@" the user may have typed. */
function normalizeHandle(value: string): string {
  return value.trim().replace(/^@+/, '').toLowerCase()
}

export default function HandleStepScreen() {
  const router = useRouter()
  const params = useLocalSearchParams<{
    firstName?: string
    lastName?: string
    email?: string
    password?: string
  }>()
  const [raw, setRaw] = useState('')
  const handle = normalizeHandle(raw)
  const valid = HANDLE_PATTERN.test(handle)
  const showError = handle.length > 0 && !valid

  return (
    <FlowScreen>
      <StepHeader onBack={() => router.back()} progress={1 / 5} />

      <View style={styles.container}>
        <Text style={styles.at}>@</Text>
        <Text variant="h2">Pick your handle</Text>
        <Text style={styles.subtitle}>
          This is your tag in the community. It&rsquo;s how sisters find you and
          mention you in Spaces.
        </Text>

        <View style={[styles.field, showError && styles.fieldError]}>
          <Text style={styles.prefix}>@</Text>
          <TextInputField value={raw} onChangeText={setRaw} />
        </View>
        {showError && (
          <Text style={styles.error}>
            Use 3 to 20 letters, numbers or underscores.
          </Text>
        )}
      </View>

      <View style={styles.fabRow}>
        <NextFab
          disabled={!valid}
          onPress={() =>
            router.push({
              pathname: '/(onboarding)/photo',
              params: { ...params, handle },
            })
          }
        />
      </View>
    </FlowScreen>
  )
}

function TextInputField({
  value,
  onChangeText,
}: {
  value: string
  onChangeText: (value: string) => void
}) {
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder="yourhandle"
      placeholderTextColor={colors.light.textSoft}
      autoCapitalize="none"
      autoCorrect={false}
      maxLength={21}
      style={styles.input}
    />
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  at: {
    fontSize: 36,
    lineHeight: 44,
    color: colors.light.primary[500],
    marginBottom: 12,
  },
  subtitle: {
    color: colors.light.textMuted,
    marginTop: 8,
    marginBottom: 28,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    height: 52,
    borderRadius: 14,
    backgroundColor: colors.light.surface,
    borderWidth: 1,
    borderColor: colors.light.border,
  },
  fieldError: {
    borderColor: colors.light.danger,
  },
  prefix: {
    fontSize: 16,
    color: colors.light.textSoft,
    marginRight: 4,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: colors.light.text,
  },
  error: {
    color: colors.light.danger,
    fontSize: 13,
    marginTop: 8,
  },
  fabRow: {
    alignItems: 'flex-end',
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
})
