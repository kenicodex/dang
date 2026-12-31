import { useTheme } from '@/hooks/use-theme'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useMemo, useRef, useState } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native'

import { FlowScreen } from '@/components/flow/FlowScreen'
import { FooterNote } from '@/components/flow/FooterNote'
import { NextFab } from '@/components/flow/NextFab'
import { StepHeader } from '@/components/flow/StepHeader'
import { Input } from '@/components/ui/Input'
import { Icon } from '@/components/ui/Icon'
import { Text } from '@/components/ui/Text'
import { validateEmail } from '@/lib/validators'
import { colors } from '@/theme/colors'

/** Sign-up form: first name, last name, email and password. */
export default function SignUpFormScreen() {
  const theme = useTheme()
  const router = useRouter()
  const params = useLocalSearchParams<{ phone?: string }>()

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const rules = useMemo(
    () => [
      { label: 'At least 8 characters', met: password.length >= 8 },
      { label: 'An uppercase letter (A–Z)', met: /[A-Z]/.test(password) },
      { label: 'A lowercase letter (a–z)', met: /[a-z]/.test(password) },
      { label: 'A number (0–9)', met: /\d/.test(password) },
    ],
    [password],
  )
  const passwordOk = rules.every((r) => r.met)
  // Scrolls a password field above the keyboard once the keyboard has opened.
  const scrollRef = useRef<ScrollView>(null)
  const passwordY = useRef(0)
  const confirmY = useRef(0)
  const scrollTo = (y: number) =>
    setTimeout(
      () =>
        scrollRef.current?.scrollTo({
          y: Math.max(0, y - 120),
          animated: true,
        }),
      300,
    )
  const scrollToPassword = () => scrollTo(passwordY.current)
  const scrollToConfirm = () => scrollTo(confirmY.current)
  const namesOk = !!firstName.trim() && !!lastName.trim()
  const emailOk = validateEmail(email.trim())
  const matches = password === confirmPassword
  const canSubmit = namesOk && emailOk && passwordOk && matches

  // Tells the user what is still missing, so a disabled Next is never a mystery.
  const missing = !namesOk
    ? 'Enter your first and last name to continue.'
    : !emailOk && email.length > 0
      ? 'Enter a valid email address.'
      : !emailOk
        ? 'Enter your email address.'
        : !passwordOk && password.length > 0
          ? 'Your password needs the items listed above.'
          : !passwordOk
            ? 'Create a password to continue.'
            : !matches && confirmPassword.length > 0
              ? 'The passwords do not match.'
              : !matches
                ? 'Confirm your password to continue.'
                : null

  const handleNext = () => {
    router.push({
      pathname: '/(onboarding)/handle',
      params: {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        password,
        phone: params.phone,
      },
    })
  }

  return (
    <FlowScreen>
      <StepHeader onBack={() => router.back()} />

      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={24}
      >
        <ScrollView
          ref={scrollRef}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
        >
          <Text variant="h2">Welcome to DANG!</Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            Let&rsquo;s start by getting to know you.
          </Text>

          <View style={styles.nameRow}>
            <View style={styles.half}>
              <Input
                containerStyle={styles.field}
                label="First name"
                required
                value={firstName}
                onChangeText={setFirstName}
                placeholder="E.G John"
                autoCapitalize="words"
                maxLength={40}
              />
            </View>
            <View style={styles.half}>
              <Input
                containerStyle={styles.field}
                label="Last name"
                required
                value={lastName}
                onChangeText={setLastName}
                placeholder="E.G Doe"
                autoCapitalize="words"
                maxLength={40}
              />
            </View>
          </View>

          <Input
            containerStyle={styles.field}
            label="Email address"
            required
            value={email}
            onChangeText={setEmail}
            placeholder="E.G Email@emailer.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <View
            onLayout={(e) => {
              passwordY.current = e.nativeEvent.layout.y
            }}
          >
            <Input
              containerStyle={styles.field}
              label="Password"
              required
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              showPasswordToggle
              autoCapitalize="none"
              autoCorrect={false}
              onFocus={() => scrollToPassword()}
            />
          </View>

          <View
            onLayout={(e) => {
              confirmY.current = e.nativeEvent.layout.y
            }}
          >
            <Input
              containerStyle={styles.field}
              label="Confirm Password"
              required
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="••••••••"
              showPasswordToggle
              autoCapitalize="none"
              autoCorrect={false}
              onFocus={() => scrollToConfirm()}
              error={
                confirmPassword && !matches
                  ? 'Passwords do not match'
                  : undefined
              }
            />
          </View>

          <View style={styles.rules}>
            {rules.map((rule) => (
              <View key={rule.label} style={styles.ruleRow}>
                <Icon
                  name={rule.met ? 'checkmark.circle.fill' : 'circle'}
                  size={14}
                  tintColor={
                    rule.met ? colors.light.primary[500] : theme.textSoft
                  }
                />
                <Text
                  style={[
                    [styles.ruleText, { color: theme.textSoft }],
                    rule.met && [styles.ruleTextMet, { color: theme.text }],
                  ]}
                >
                  {rule.label}
                </Text>
              </View>
            ))}
            <Text style={[styles.recommended, { color: theme.textMuted }]}>
              Recommended: two unrelated words and a number, like Lemon Harbor
              84
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={styles.footer}>
        {missing && (
          <Text style={[styles.missing, { color: theme.danger }]}>
            {missing}
          </Text>
        )}
        <FooterNote icon="lock.fill">
          Your data is encrypted and secure
        </FooterNote>
        <View style={styles.fabRow}>
          <NextFab disabled={!canSubmit} onPress={handleNext} />
        </View>
      </View>
    </FlowScreen>
  )
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  container: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24,
  },
  subtitle: {
    marginTop: 6,
    marginBottom: 20,
  },
  nameRow: {
    flexDirection: 'row',
    gap: 12,
  },
  field: {
    marginBottom: 20,
  },
  half: {
    flex: 1,
  },
  rules: {
    marginTop: -8,
    marginBottom: 20,
    gap: 4,
  },
  ruleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ruleText: {
    fontSize: 13,
  },
  ruleTextMet: {},
  recommended: {
    fontSize: 12,
    marginTop: 2,
  },
  missing: {
    fontSize: 13,
    marginBottom: 8,
    paddingHorizontal: 24,
  },
  footer: {
    paddingBottom: 16,
  },
  fabRow: {
    alignItems: 'flex-end',
    paddingHorizontal: 24,
    marginTop: 12,
  },
})
