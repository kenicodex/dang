import { useTheme } from '@/hooks/use-theme'
import { useEffect, useState } from 'react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'

import { Text } from '@/components/ui/Text'
import { FlowScreen } from '@/components/flow/FlowScreen'
import { OtpInput } from '@/components/flow/OtpInput'
import { NextFab } from '@/components/flow/NextFab'
import { StepHeader } from '@/components/flow/StepHeader'
import { ApiError } from '@/api/client'
import {
  useCheckPasswordResetCodeMutation,
  useRequestPasswordResetMutation,
} from '@/api/hooks/auth.hooks'
import { useUIStore } from '@/store/useUIStore'
import { colors } from '@/theme/colors'
import { DismissKeyboardView } from '@/components/ui/DismissKeyboardView'

const CODE_LENGTH = 6
const RESEND_SECONDS = 30

/** Step 2 of forgot-password: the user enters the code sent to their email. */
export default function ResetCodeScreen() {
  const theme = useTheme()
  const router = useRouter()
  const { email = '' } = useLocalSearchParams<{ email?: string }>()
  const showToast = useUIStore((s) => s.showToast)
  const { mutateAsync: requestPasswordReset, isPending: isResending } =
    useRequestPasswordResetMutation()
  const { mutateAsync: checkPasswordResetCode } =
    useCheckPasswordResetCodeMutation()
  const [checking, setChecking] = useState(false)
  const [code, setCode] = useState('')
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS)

  useEffect(() => {
    if (secondsLeft === 0) return
    const timer = setInterval(
      () => setSecondsLeft((s) => Math.max(s - 1, 0)),
      1000,
    )
    return () => clearInterval(timer)
  }, [secondsLeft])

  const handleResend = async () => {
    try {
      const { accepted } = await requestPasswordReset({ email })
      if (!accepted) {
        showToast('Could not send a new code. Please try again.', 'error')
        return
      }
      setSecondsLeft(RESEND_SECONDS)
      showToast('A new code has been sent to your email.', 'success')
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Could not send a new code. Please try again.'
      showToast(message, 'error')
    }
  }

  const handleNext = async () => {
    setChecking(true)
    try {
      // Confirm the code is still valid before showing the new-password screen.
      const { valid } = await checkPasswordResetCode({ email, code })
      if (!valid) {
        showToast('That code is invalid or has expired.', 'error')
        return
      }
      router.push({
        pathname: '/(auth)/reset-password',
        params: { email, code },
      })
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : 'That code is invalid or has expired.',
        'error',
      )
    } finally {
      setChecking(false)
    }
  }

  return (
    <FlowScreen>
      <DismissKeyboardView>
        <StepHeader onBack={() => router.back()} />

        <View style={styles.container}>
          <View style={styles.iconRing}>
            <Text style={styles.emoji}>📧</Text>
          </View>

          <Text variant="h2" style={styles.headline}>
            Enter reset code
          </Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            We sent a {CODE_LENGTH}-digit code to{' '}
            <Text style={[styles.subtitleStrong, { color: theme.text }]}>
              {email}
            </Text>
            .
          </Text>

          <OtpInput
            length={CODE_LENGTH}
            value={code}
            onChangeText={setCode}
            autoFocus
          />

          <View style={styles.resendRow}>
            {secondsLeft > 0 ? (
              <Text style={[styles.resendText, { color: theme.textMuted }]}>
                Didn&rsquo;t get a code? Resend in 0:
                {secondsLeft.toString().padStart(2, '0')}
              </Text>
            ) : (
              <Pressable onPress={handleResend} disabled={isResending}>
                <Text style={styles.resendLink}>Resend code</Text>
              </Pressable>
            )}
          </View>
        </View>

        <View style={styles.fabRow}>
          <NextFab
            onPress={handleNext}
            disabled={code.length < CODE_LENGTH || checking}
          />
        </View>
      </DismissKeyboardView>
    </FlowScreen>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  iconRing: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 1.5,
    borderColor: colors.light.primary[100],
    backgroundColor: colors.light.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emoji: {
    fontSize: 36,
    lineHeight: 44,
  },
  headline: {
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 28,
    lineHeight: 20,
  },
  subtitleStrong: {
    fontWeight: '700',
  },
  resendRow: {
    marginTop: 24,
  },
  resendText: {
    fontSize: 13,
  },
  resendLink: {
    color: colors.light.primary[500],
    fontWeight: '700',
    fontSize: 13,
  },
  fabRow: {
    alignItems: 'flex-end',
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
})
