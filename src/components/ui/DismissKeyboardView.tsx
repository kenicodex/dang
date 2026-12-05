import type { ReactNode } from 'react'
import { Keyboard, Pressable, StyleSheet } from 'react-native'

/**
 * Dismisses the keyboard when the user taps empty space around the content.
 * Buttons, inputs and other pressables handle their own taps first, so only taps
 * on the background reach this wrapper.
 */
export function DismissKeyboardView({ children }: { children: ReactNode }) {
  return (
    <Pressable style={styles.fill} onPress={Keyboard.dismiss} accessible={false}>
      {children}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
})
