import { useRef } from 'react'
import {
  Modal,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { WebView } from 'react-native-webview'

import { Icon } from '@/components/ui/Icon'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'

interface CheckoutWebViewProps {
  /** Hosted checkout URL from the server. The modal is open while this is set. */
  url?: string
  /** Called once when the user closes the page. `completed` is true when the gateway redirected back. */
  onClose: (completed: boolean) => void
  /** Called once the modal has fully dismissed, so the caller can navigate safely. */
  onDismissed?: () => void
}

/** Paystack adds trxref/reference to the callback URL after a payment attempt. */
const CALLBACK_PATTERN = /[?&](trxref|reference)=/

/**
 * In-app payment page. Payment is confirmed by the server (webhook), so the caller
 * should refetch its data after onClose(true) rather than trusting the redirect.
 */
export function CheckoutWebView({
  url,
  onClose,
  onDismissed,
}: CheckoutWebViewProps) {
  const theme = useTheme()
  const finished = useRef(false)

  const finish = (completed: boolean) => {
    if (finished.current) return
    finished.current = true
    onClose(completed)
  }

  return (
    <Modal
      visible={!!url}
      animationType="slide"
      presentationStyle="fullScreen"
      onShow={() => {
        finished.current = false
      }}
      onDismiss={() => onDismissed?.()}
      onRequestClose={() => finish(false)}
    >
      {/* Android modals can draw under the status bar, so pad by its height there. */}
      <View
        style={[
          styles.safeArea,
          { backgroundColor: theme.bg },
          Platform.OS === 'android' && {
            paddingTop: StatusBar.currentHeight ?? 0,
          },
        ]}
      >
        <SafeAreaView
          style={styles.safeArea}
          edges={Platform.OS === 'android' ? ['bottom'] : ['top', 'bottom']}
        >
          <View style={styles.header}>
            <Pressable
              style={[styles.closeButton, { backgroundColor: theme.surface }]}
              onPress={() => finish(false)}
              accessibilityRole="button"
              accessibilityLabel="Close payment"
              hitSlop={12}
            >
              <Icon name="xmark" size={16} tintColor={theme.text} />
            </Pressable>
            <Text variant="h3" style={styles.title}>
              Secure payment
            </Text>
            <View style={styles.spacer} />
          </View>
          {!!url && (
            <WebView
              source={{ uri: url }}
              startInLoadingState
              onNavigationStateChange={(nav) => {
                if (CALLBACK_PATTERN.test(nav.url)) finish(true)
              }}
            />
          )}
        </SafeAreaView>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    textAlign: 'center',
  },
  spacer: {
    width: 36,
  },
})
