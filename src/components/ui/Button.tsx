import { useTheme } from '@/hooks/use-theme'
import { ReactNode } from 'react'
import {
  ActivityIndicator,
  Pressable,
  PressableProps,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
  StyleProp,
} from 'react-native'

import { colors } from '@/theme/colors'

type Variant = 'primary' | 'outline' | 'secondary' | 'ghost' | 'danger'
type Size = 'sm' | 'md' | 'lg'

interface ButtonProps extends PressableProps {
  variant?: Variant
  size?: Size
  title: string
  icon?: ReactNode
  loading?: boolean
  disabled?: boolean
  /** Overrides the label color/weight — for one-off tinted buttons that don't match a variant. */
  textStyle?: StyleProp<TextStyle>
}

export function Button({
  variant = 'primary',
  size = 'md',
  title,
  icon,
  loading,
  disabled,
  style,
  textStyle,
  ...props
}: ButtonProps) {
  const theme = useTheme()
  return (
    <Pressable
      disabled={disabled || loading}
      style={[
        styles.base,
        styles[`variant_${variant}`],
        styles[`size_${size}`],
        (disabled || loading) && styles.disabled,
        style as ViewStyle,
      ]}
      accessibilityRole="button"
      accessibilityLabel={title}
      {...props}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === 'outline' ? theme.text : '#FFFFFF'}
        />
      ) : (
        <View style={styles.content}>
          {icon}
          <Text style={[styles.text, styles[`text_${variant}`], textStyle]}>
            {title}
          </Text>
        </View>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  variant_primary: {},
  variant_outline: {
    borderWidth: 1.5,
  },
  variant_secondary: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
  },
  variant_ghost: {
    backgroundColor: 'transparent',
  },
  variant_danger: {},
  size_sm: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  size_md: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  size_lg: {
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  disabled: {
    opacity: 0.4,
  },
  text: {
    fontWeight: '600',
    fontSize: 16,
  },
  text_primary: {},
  text_outline: {},
  text_secondary: {},
  text_ghost: {},
  text_danger: {},
})
