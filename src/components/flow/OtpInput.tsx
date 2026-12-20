import type { TextInput as RNTextInput } from 'react-native'
import { TextInput } from '@/components/ui/AppText'
import { useTheme } from '@/hooks/use-theme'
import { useRef } from 'react'
import {
  TextInputKeyPressEvent,
  View,
  StyleSheet,
  useWindowDimensions,
} from 'react-native'
import { colors } from '@/theme/colors'

interface OtpInputProps {
  length?: number
  value: string
  onChangeText: (value: string) => void
  autoFocus?: boolean
  /** Horizontal space already consumed by the surrounding screen (padding on both sides). */
  horizontalInset?: number
}

const MAX_BOX_SIZE = 56
const MIN_BOX_SIZE = 40
const MAX_GAP = 12
const MIN_GAP = 6

export function OtpInput({
  length = 4,
  value,
  onChangeText,
  autoFocus,
  horizontalInset = 48,
}: OtpInputProps) {
  const theme = useTheme()
  const inputs = useRef<Array<RNTextInput | null>>([])
  const { width: screenWidth } = useWindowDimensions()

  const availableWidth = screenWidth - horizontalInset
  const gap = Math.min(
    MAX_GAP,
    Math.max(
      MIN_GAP,
      (availableWidth - length * MIN_BOX_SIZE) / Math.max(length - 1, 1),
    ),
  )
  const boxSize = Math.min(
    MAX_BOX_SIZE,
    Math.max(MIN_BOX_SIZE, (availableWidth - gap * (length - 1)) / length),
  )

  const setDigit = (index: number, digit: string) => {
    const next = value.split('')
    next[index] = digit
    onChangeText(next.join('').slice(0, length))
    if (digit && index < length - 1) {
      inputs.current[index + 1]?.focus()
    }
  }

  /**
   * Input from a box: a typed digit, or a whole code (keyboard suggestion, SMS autofill, paste).
   * A whole code fills from this box onward, and focus moves to the next empty box.
   */
  const onBoxChange = (index: number, text: string) => {
    const digits = text.replace(/[^0-9]/g, '')
    const current = value[index] ?? ''
    // A digit typed into a filled box arrives as "old + new": keep only the new one.
    const incoming =
      current && digits.length > 1 && digits[0] === current
        ? digits.slice(1)
        : digits
    if (incoming.length <= 1) {
      setDigit(index, incoming)
      return
    }
    const filled = (value.slice(0, index) + incoming).slice(0, length)
    onChangeText(filled)
    inputs.current[Math.min(filled.length, length - 1)]?.focus()
  }

  const onKeyPress = (index: number, e: TextInputKeyPressEvent) => {
    if (e.nativeEvent.key === 'Backspace' && !value[index] && index > 0) {
      inputs.current[index - 1]?.focus()
    }
  }

  return (
    <View style={[styles.row, { gap }]}>
      {Array.from({ length }).map((_, index) => {
        const digit = value[index] ?? ''
        return (
          <TextInput
            key={index}
            ref={(ref) => {
              inputs.current[index] = ref
            }}
            style={[
              [
                styles.box,
                {
                  borderColor: theme.border,
                  backgroundColor: theme.surface,
                  color: theme.text,
                },
              ],
              { width: boxSize, height: boxSize, fontSize: boxSize * 0.4 },
              digit && styles.boxFilled,
            ]}
            value={digit}
            onChangeText={(d) => onBoxChange(index, d)}
            onKeyPress={(e) => onKeyPress(index, e)}
            keyboardType="number-pad"
            // The keyboard suggestion and SMS autofill send the whole code, so no per-box limit.
            textContentType="oneTimeCode"
            autoComplete="sms-otp"
            importantForAutofill="yes"
            autoFocus={autoFocus && index === 0}
            textAlign="center"
          />
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignSelf: 'stretch',
  },
  box: {
    borderRadius: 14,
    borderWidth: 1.5,
    fontWeight: '700',
  },
  boxFilled: {
    borderColor: colors.light.primary[500],
  },
})
