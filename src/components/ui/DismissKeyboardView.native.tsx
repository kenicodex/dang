import { useRef, type ReactNode } from 'react'
import { Keyboard, StyleSheet, View, type GestureResponderEvent } from 'react-native'

/** Only the parts of React Native's focused-input module this file uses (the module has no public typings). */
type FocusedInput = {
  measureInWindow: (callback: (x: number, y: number, width: number, height: number) => void) => void
}
interface TextInputStateModule {
  currentlyFocusedInput: () => unknown
}
// eslint-disable-next-line @typescript-eslint/no-require-imports
const TextInputState: TextInputStateModule = require('react-native/Libraries/Components/TextInput/TextInputState').default

/** A finger that moves more than this many points is a scroll or swipe, not a tap. */
const TAP_SLOP = 10
/** Gives the tap time to move focus to an input before we decide whether to dismiss. */
const FOCUS_SETTLE_MS = 120

type TouchOrigin = {
  x: number
  y: number
  focused: unknown
}

/**
 * Dismisses the keyboard when the user taps empty space outside the focused input.
 *
 * This is a plain View that only observes touches; it never becomes the touch responder,
 * so buttons, inputs and scroll views keep their own gestures. A tap dismisses only when
 * all of these hold: the finger barely moved, the focused input did not change because of
 * this tap (tapping into another field keeps the keyboard), and the tap was outside the
 * focused input's frame.
 */
function isFocusedInput(value: unknown): value is FocusedInput {
  return typeof value === 'object' && value !== null && 'measureInWindow' in value
}

export function DismissKeyboardView({ children }: { children: ReactNode }) {
  const origin = useRef<TouchOrigin | null>(null)

  const onTouchStart = (e: GestureResponderEvent) => {
    origin.current = {
      x: e.nativeEvent.pageX,
      y: e.nativeEvent.pageY,
      focused: TextInputState.currentlyFocusedInput(),
    }
  }

  const onTouchEnd = (e: GestureResponderEvent) => {
    const start = origin.current
    origin.current = null
    if (!start) return
    const tapX = e.nativeEvent.pageX
    const tapY = e.nativeEvent.pageY
    if (__DEV__) console.log('[dismiss] touchEnd', { tapX, tapY, moved: Math.abs(tapX - start.x) + Math.abs(tapY - start.y), hadFocus: !!start.focused })
    if (Math.abs(tapX - start.x) > TAP_SLOP || Math.abs(tapY - start.y) > TAP_SLOP) return

    setTimeout(() => {
      const focusedNow = TextInputState.currentlyFocusedInput()
      if (__DEV__) console.log('[dismiss] settle', { hasFocusNow: !!focusedNow, sameFocus: focusedNow === start.focused, isHost: isFocusedInput(focusedNow) })
      if (!focusedNow) return
      // Focus moved because of this tap, so the user is switching fields: keep the keyboard open.
      if (focusedNow !== start.focused) return
      if (!isFocusedInput(focusedNow)) return

      focusedNow.measureInWindow((x, y, width, height) => {
        if (__DEV__) console.log('[dismiss] frame', { x, y, width, height, tapX, tapY })
        const insideFocusedInput = tapX >= x && tapX <= x + width && tapY >= y && tapY <= y + height
        if (!insideFocusedInput) Keyboard.dismiss()
      })
    }, FOCUS_SETTLE_MS)
  }

  return (
    <View style={styles.fill} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
})
