import { type ReactNode } from 'react'
import { StyleSheet, ViewStyle } from 'react-native'
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated'

interface PageEnterProps {
  children: ReactNode
  style?: ViewStyle
}

/**
 * Fades a screen's content in and lifts it slightly, so pages arrive smoothly
 * instead of popping. Wrap the root of a screen's content.
 */
export function PageEnter({ children, style }: PageEnterProps) {
  return (
    <Animated.View
      entering={FadeInDown.duration(280).springify().damping(22)}
      style={[styles.root, style]}
    >
      {children}
    </Animated.View>
  )
}

/** Plain fade for content that appears after loading (lists, cards). */
export const FadeInContent = FadeIn.duration(220)

const styles = StyleSheet.create({
  root: { flex: 1 },
})
