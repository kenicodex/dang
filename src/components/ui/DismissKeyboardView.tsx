import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'

/**
 * Web has no soft keyboard to dismiss, so this is a plain pass-through.
 * Native builds use DismissKeyboardView.native.tsx instead.
 */
export function DismissKeyboardView({ children }: { children: ReactNode }) {
  return <View style={styles.fill}>{children}</View>
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
})
