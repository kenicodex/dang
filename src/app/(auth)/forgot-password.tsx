import { useTheme } from '@/hooks/use-theme'
import { useState } from 'react'
import { useRouter } from 'expo-router'
import { StyleSheet, View } from 'react-native'

import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Text } from '@/components/ui/Text'
import { FlowScreen } from '@/components/flow/FlowScreen'
import { StepHeader } from '@/components/flow/StepHeader'
import { ApiError } from '@/api/client'
import { useRequestPasswordResetMutation } from '@/api/hooks/auth.hooks'
import { useUIStore } from '@/store/useUIStore'

export default function ForgotPasswordScreen() {
  const theme = useTheme()
  const router = useRouter()
  const { mutateAsync: requestPasswordReset, isPending: isLoading } =
    useRequestPasswordResetMutation()
  const showToast = useUIStore((s) => s.showToast)
  const [email, setEmail] = useState('')

  const handleSubmit = async () => {
    try {
      const { accepted } = await requestPasswordReset({ email: email.trim() })
      if (accepted) {
        router.push({
          pathname: '/(auth)/reset-code',
          params: { email: email.trim() },
        })
      } else {
        showToast('Could not send a reset code. Please try again.', 'error')
      }
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Something went wrong. Please try again.'
      showToast(message, 'error')
    }
  }

  return (
    <FlowScreen>
      <StepHeader onBack={() => router.back()} />

      <View style={styles.container}>
        <Text style={styles.emoji}>🔑</Text>
        <Text variant="h2">Forgot your password?</Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>
          Enter the email on your account and we&rsquo;ll send you a code to
          reset it.
        </Text>

        <Input
          label="Email address"
          required
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />

        <Button
          title="Send reset code"
          variant="primary"
          size="lg"
          loading={isLoading}
          disabled={!email.trim()}
          style={styles.submit}
          onPress={handleSubmit}
        />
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
    lineHeight: 20,
  },
  submit: {
    alignSelf: 'stretch',
    marginTop: 24,
  },
})
