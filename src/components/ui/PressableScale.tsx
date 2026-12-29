import { useState } from 'react'
import {
  Animated,
  Pressable,
  PressableProps,
  StyleProp,
  ViewStyle,
} from 'react-native'

const AnimatedPressable = Animated.createAnimatedComponent(Pressable)

interface PressableScaleProps extends PressableProps {
  /** Scale while pressed. Defaults to a subtle 0.97 squeeze. */
  scaleTo?: number
  style?: StyleProp<ViewStyle>
}

/**
 * Pressable that squeezes slightly while held and springs back on release.
 * Drop-in for Pressable on buttons and tappable controls.
 */
export function PressableScale({
  scaleTo = 0.97,
  style,
  onPressIn,
  onPressOut,
  disabled,
  ...props
}: PressableScaleProps) {
  const [scale] = useState(() => new Animated.Value(1))

  const animateTo = (to: number, damping: number, stiffness: number) =>
    Animated.spring(scale, {
      toValue: to,
      damping,
      stiffness,
      useNativeDriver: true,
    }).start()

  return (
    <AnimatedPressable
      disabled={disabled}
      onPressIn={(e) => {
        animateTo(scaleTo, 18, 420)
        onPressIn?.(e)
      }}
      onPressOut={(e) => {
        animateTo(1, 14, 300)
        onPressOut?.(e)
      }}
      style={[style, { transform: [{ scale }] }]}
      {...props}
    />
  )
}
