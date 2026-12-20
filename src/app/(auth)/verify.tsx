import { useTheme } from '@/hooks/use-theme'
import { useEffect, useState } from 'react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'

import { Text } from '@/components/ui/Text'
import { FlowScreen } from '@/components/flow/FlowScreen'
import { StepHeader } from '@/components/flow/StepHeader'
import { NextFab } from '@/components/flow/NextFab'
import { OtpInput } from '@/components/flow/OtpInput'
import { ApiError } from '@/api/client'
import {
  useSendOtpMutation,
  useVerifyOtpMutation,
} from '@/api/hooks/auth.hooks'
import { useUIStore } from '@/store/useUIStore'
import { colors } from '@/theme/colors'
import { DismissKeyboardView } from '@/components/ui/DismissKeyboardView'
import { useBlockBackWhile } from '@/hooks/useBlockBackWhile'

const CODE_LENGTH = 6
const RESEND_SECONDS = 28

function maskPhone(phone: string) {
  return `${phone.slice(0, -4)}****`
}

export default function VerifyScreen() {
  const theme = useTheme()
  const router = useRouter()
  const { phone = '+234 812 345 6789' } = useLocalSearchParams<{
    phone?: string
  }>()
  const { mutateAsync: verifyOtp, isPending: isLoading } =
    useVerifyOtpMutation()
  const { mutateAsync: sendOtp } = useSendOtpMutation()
  useBlockBackWhile(isLoading)
  const showToast = useUIStore((s) => s.showToast)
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
    setSecondsLeft(RESEND_SECONDS)
    try {
      await sendOtp({ phone })
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : 'Could not resend code.'
      showToast(message, 'error')
    }
  }

  const handleNext = async () => {
    try {
      await verifyOtp({ phone, code })
      router.replace({ pathname: '/(auth)/email', params: { phone } })
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'That code didn’t work. Please try again.'
      showToast(message, 'error')
    }
  }

  return (
    <FlowScreen>
      <DismissKeyboardView>
        <StepHeader onBack={() => router.back()} />

        <View style={styles.container}>
          <View style={styles.iconRing}>
            <Text style={styles.emoji}>🔒</Text>
          </View>

          <Text variant="h2" style={styles.headline}>
            Enter your code
          </Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            We sent a {CODE_LENGTH}-digit code to{'\n'}
            <Text style={[styles.subtitleStrong, { color: theme.text }]}>
              {maskPhone(phone)}
            </Text>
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
              <Pressable onPress={handleResend}>
                <Text style={styles.resendLink}>Resend code</Text>
              </Pressable>
            )}
            <Pressable onPress={() => router.back()}>
              <Text style={[styles.altMethod, { color: theme.textSoft }]}>
                or try a different method
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.fabRow}>
          <NextFab
            onPress={handleNext}
            disabled={code.length < CODE_LENGTH}
            loading={isLoading}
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
    alignItems: 'center',
    gap: 10,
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
  altMethod: {
    fontSize: 13,
  },
  fabRow: {
    alignItems: 'flex-end',
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
})
