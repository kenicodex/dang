import { Text } from '@/components/ui/AppText'
import { Component, type ErrorInfo, type ReactNode } from 'react'
import { useAppearanceStore } from '@/store/useAppearanceStore'
import { resolveScheme, themes } from '@/theme/themes'
import { Appearance, Pressable, StyleSheet, View } from 'react-native'
import { reportError } from '@/lib/errorReporting'

interface Props {
  children: ReactNode
  /** Full-screen fallback for the app root; `silent` renders nothing for overlay components. */
  variant?: 'full' | 'silent'
  onReset?: () => void
}

interface State {
  error: Error | null
}

/**
 * Catches render errors in its subtree so one broken component cannot blank the whole app.
 * Errors are forwarded to the crash reporter via reportError.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    reportError(error, {
      componentStack: info.componentStack ?? undefined,
      boundary: 'root',
    })
  }

  private reset = () => {
    this.setState({ error: null })
    this.props.onReset?.()
  }

  render() {
    if (!this.state.error) return this.props.children
    if (this.props.variant === 'silent') return null

    // Class components cannot call hooks, so read the current scheme directly.
    const theme =
      themes[
        resolveScheme(
          useAppearanceStore.getState().preference,
          Appearance.getColorScheme(),
        )
      ]
    return (
      <View
        style={[styles.container, { backgroundColor: theme.surface }]}
        accessibilityRole="alert"
      >
        <Text style={[styles.title, { color: theme.text }]}>
          Something went wrong
        </Text>
        <Text style={[styles.body, { color: theme.textMuted }]}>
          The app hit an unexpected problem. Try again, and if it keeps
          happening, restart the app.
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Try again"
          onPress={this.reset}
          style={({ pressed }) => [
            styles.button,
            pressed && styles.buttonPressed,
          ]}
          android_ripple={{ color: 'rgba(255,255,255,0.2)' }}
        >
          <Text style={styles.buttonText}>Try again</Text>
        </Pressable>
      </View>
    )
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',

    textAlign: 'center',
  },
  body: { fontSize: 15, textAlign: 'center', lineHeight: 22 },
  button: {
    marginTop: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#111111',
    minHeight: 48,
    justifyContent: 'center',
  },
  buttonPressed: { opacity: 0.8 },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
})
