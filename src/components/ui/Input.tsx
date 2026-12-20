import { Text, TextInput } from '@/components/ui/AppText'
import { useTheme } from '@/hooks/use-theme'
import { Icon } from '@/components/ui/Icon'
import { ReactNode, useState } from 'react'
import {
  Pressable,
  StyleSheet,
  TextInputProps,
  View,
  ViewStyle,
  StyleProp,
} from 'react-native'
import { colors } from '@/theme/colors'

interface InputProps extends TextInputProps {
  label?: string
  required?: boolean
  error?: string
  helperText?: string
  containerStyle?: StyleProp<ViewStyle>
  leftIcon?: ReactNode
  /** Renders an eye / eye-slash toggle inside the field; pairs with secureTextEntry. */
  showPasswordToggle?: boolean
}

export function Input({
  label,
  required,
  error,
  helperText,
  containerStyle,
  leftIcon,
  showPasswordToggle,
  style,
  onFocus,
  onBlur,
  secureTextEntry,
  ...props
}: InputProps) {
  const theme = useTheme()
  const [isFocused, setIsFocused] = useState(false)
  const [revealed, setRevealed] = useState(false)

  return (
    <View style={containerStyle}>
      {label && (
        <Text style={[styles.label, { color: theme.textAlt }]}>
          {label}
          {required && (
            <Text style={[styles.required, { color: theme.danger }]}> *</Text>
          )}
        </Text>
      )}
      <View
        style={[
          [
            styles.field,
            { borderColor: theme.border, backgroundColor: theme.surface },
          ],
          isFocused && styles.fieldFocused,
          !!error && styles.fieldError,
        ]}
      >
        {leftIcon && <View style={styles.leftIcon}>{leftIcon}</View>}
        <TextInput
          style={[
            [styles.input, { color: theme.text }],
            !!leftIcon && styles.inputWithLeftIcon,
            style,
          ]}
          placeholderTextColor={theme.textSoft}
          secureTextEntry={showPasswordToggle ? !revealed : secureTextEntry}
          onFocus={(e) => {
            setIsFocused(true)
            onFocus?.(e)
          }}
          onBlur={(e) => {
            setIsFocused(false)
            onBlur?.(e)
          }}
          {...props}
        />
        {showPasswordToggle && (
          <Pressable
            hitSlop={8}
            onPress={() => setRevealed((v) => !v)}
            style={styles.toggle}
          >
            <Icon
              name={revealed ? 'eye.slash' : 'eye'}
              size={18}
              tintColor={theme.textSoft}
            />
          </Pressable>
        )}
      </View>
      {(error || helperText) && (
        <Text
          style={[
            [styles.helperText, { color: theme.textMuted }],
            !!error && [styles.errorText, { color: theme.danger }],
          ]}
        >
          {error || helperText}
        </Text>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  required: {},
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 16,
  },
  fieldFocused: {
    borderColor: colors.light.primary[500],
  },
  fieldError: {
    borderColor: colors.light.danger,
  },
  leftIcon: {
    paddingLeft: 16,
  },
  input: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
  },
  inputWithLeftIcon: {
    paddingLeft: 10,
  },
  toggle: {
    paddingHorizontal: 14,
  },
  helperText: {
    fontSize: 13,
    marginTop: 6,
  },
  errorText: {},
})
