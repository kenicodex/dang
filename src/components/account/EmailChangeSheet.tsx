import { Text, TextInput } from '@/components/ui/AppText'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import {
  useConfirmEmailChangeCodeMutation,
  useRequestEmailChangeMutation,
} from '@/api/hooks/auth.hooks'
import { ApiError } from '@/api/client'
import { OtpInput } from '@/components/flow/OtpInput'
import { Button } from '@/components/ui/Button'
import { Sheet } from '@/components/ui/Sheet'
import { useTheme } from '@/hooks/use-theme'
import { useUIStore } from '@/store/useUIStore'

interface EmailChangeSheetProps {
  visible: boolean
  onClose: () => void
  /** Called after the server confirms the new email address. */
  onUpdated?: (email: string) => void
}

/**
 * Changes the signed-in member's email with a 6-digit code.
 * Step 1 POST /auth/email/change (newEmail, currentPassword) sends the code to the new address.
 * Step 2 POST /auth/email/change/verify (code) confirms it.
 */
export function EmailChangeSheet({
  visible,
  onClose,
  onUpdated,
}: EmailChangeSheetProps) {
  const theme = useTheme()
  const showToast = useUIStore((s) => s.showToast)
  const { mutateAsync: requestEmailChange, isPending: isSending } =
    useRequestEmailChangeMutation()
  const { mutateAsync: confirmCode, isPending: isConfirming } =
    useConfirmEmailChangeCodeMutation()
  const [step, setStep] = useState<'enter' | 'code'>('enter')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const newEmail = email.trim()

  const close = () => {
    onClose()
    setStep('enter')
    setEmail('')
    setPassword('')
    setCode('')
  }

  const sendCode = async () => {
    try {
      await requestEmailChange({ newEmail, currentPassword: password })
      setStep('code')
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : 'Could not send verification code.',
        'error',
      )
    }
  }

  const verify = async () => {
    try {
      await confirmCode(code)
      showToast('Email address updated.', 'success')
      onUpdated?.(newEmail)
      close()
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : "That code didn't work. Please try again.",
        'error',
      )
    }
  }

  return (
    <Sheet visible={visible} onClose={close} title="Update Email Address">
      {step === 'enter' ? (
        <>
          <Text style={[styles.label, { color: theme.textAlt }]}>
            New email address
          </Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor={theme.textSoft}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            style={[
              styles.input,
              {
                borderColor: theme.border,
                color: theme.text,
                backgroundColor: theme.surface,
              },
            ]}
          />
          <Text style={[styles.label, { color: theme.textAlt }]}>
            Current password
          </Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="Your current password"
            placeholderTextColor={theme.textSoft}
            style={[
              styles.input,
              {
                borderColor: theme.border,
                color: theme.text,
                backgroundColor: theme.surface,
              },
            ]}
          />
          <Text style={[styles.helper, { color: theme.textMuted }]}>
            A verification code will be sent to your new email address.
          </Text>
          <Button
            title="Send Code"
            disabled={!newEmail || !password}
            loading={isSending}
            onPress={sendCode}
          />
          <Pressable style={styles.cancel} onPress={close}>
            <Text style={[styles.cancelText, { color: theme.textMuted }]}>
              Cancel
            </Text>
          </Pressable>
        </>
      ) : (
        <>
          <Text style={[styles.label, { color: theme.textAlt }]}>
            Enter the code sent to {newEmail}
          </Text>
          <View style={styles.otp}>
            <OtpInput
              length={6}
              value={code}
              onChangeText={setCode}
              autoFocus
            />
          </View>
          <Button
            title="Verify & Save"
            disabled={code.length < 6}
            loading={isConfirming}
            onPress={verify}
          />
        </>
      )}
    </Sheet>
  )
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '600', marginBottom: 8 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 15,
    marginBottom: 12,
  },
  helper: { fontSize: 13, marginBottom: 16 },
  cancel: { alignItems: 'center', paddingVertical: 12 },
  cancelText: { fontSize: 15 },
  otp: { alignItems: 'center', marginVertical: 16 },
})
