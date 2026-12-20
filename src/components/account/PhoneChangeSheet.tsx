import { Text, TextInput } from '@/components/ui/AppText'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import {
  useConfirmPhoneChangeMutation,
  useRequestPhoneChangeMutation,
} from '@/api/hooks/auth.hooks'
import { ApiError } from '@/api/client'
import { OtpInput } from '@/components/flow/OtpInput'
import { Button } from '@/components/ui/Button'
import { Sheet } from '@/components/ui/Sheet'
import { useTheme } from '@/hooks/use-theme'
import { useUIStore } from '@/store/useUIStore'

const DIAL_CODE = '+234'

interface PhoneChangeSheetProps {
  visible: boolean
  onClose: () => void
  /** Called after the server confirms the new number. */
  onUpdated?: (phone: string) => void
}

/**
 * Changes the signed-in member's phone number with a one-time code.
 * Step 1 POST /auth/phone/change/send-otp, step 2 POST /auth/phone/change/verify-otp.
 * Used by both Settings and Edit Profile so the two screens behave the same.
 */
export function PhoneChangeSheet({
  visible,
  onClose,
  onUpdated,
}: PhoneChangeSheetProps) {
  const theme = useTheme()
  const showToast = useUIStore((s) => s.showToast)
  const { mutateAsync: requestPhoneChange, isPending: isSending } =
    useRequestPhoneChangeMutation()
  const { mutateAsync: confirmPhoneChange, isPending: isConfirming } =
    useConfirmPhoneChangeMutation()
  const [step, setStep] = useState<'enter' | 'code'>('enter')
  const [number, setNumber] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const fullNumber = `${DIAL_CODE}${number.trim()}`

  const close = () => {
    onClose()
    setStep('enter')
    setNumber('')
    setCode('')
    setPassword('')
  }

  const sendCode = async () => {
    try {
      await requestPhoneChange({
        newPhone: fullNumber,
        currentPassword: password,
      })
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
      await confirmPhoneChange({ newPhone: fullNumber, code })
      showToast('Phone number updated.', 'success')
      onUpdated?.(fullNumber)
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
    <Sheet visible={visible} onClose={close} title="Update Phone Number">
      {step === 'enter' ? (
        <>
          <Text style={[styles.label, { color: theme.textAlt }]}>
            Phone Number
          </Text>
          <View style={styles.row}>
            <View
              style={[
                styles.code,
                { borderColor: theme.border, backgroundColor: theme.surface },
              ]}
            >
              <Text style={[styles.codeText, { color: theme.text }]}>
                {DIAL_CODE}
              </Text>
            </View>
            <TextInput
              value={number}
              onChangeText={setNumber}
              placeholder="8219876123"
              placeholderTextColor={theme.textSoft}
              keyboardType="phone-pad"
              style={[
                styles.input,
                {
                  borderColor: theme.border,
                  color: theme.text,
                  backgroundColor: theme.surface,
                },
              ]}
            />
          </View>
          <Text style={[styles.helper, { color: theme.textMuted }]}>
            A verification code will be sent to your new phone number.
          </Text>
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
              styles.passwordInput,
              {
                borderColor: theme.border,
                color: theme.text,
                backgroundColor: theme.surface,
              },
            ]}
          />
          <Button
            title="Send Code"
            disabled={!number.trim() || !password}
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
            Enter the code sent to {fullNumber}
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
  row: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  code: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  codeText: { fontSize: 15, fontWeight: '600' },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 15,
  },
  helper: { fontSize: 13, marginBottom: 16 },
  passwordInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 15,
    marginBottom: 12,
  },
  cancel: { alignItems: 'center', paddingVertical: 12 },
  cancelText: { fontSize: 15 },
  otp: { alignItems: 'center', marginVertical: 16 },
})
