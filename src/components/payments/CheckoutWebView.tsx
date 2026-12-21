import { useRef } from 'react'
import {
  Modal,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native'
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'
import { WebView } from 'react-native-webview'

import { Icon } from '@/components/ui/Icon'
import { Text } from '@/components/ui/Text'
import { useResolvedScheme, useTheme } from '@/hooks/use-theme'
import { StatusBar as ExpoStatusBar } from 'expo-status-bar'

interface CheckoutWebViewProps {
  /** Hosted checkout URL from the server. The modal is open while this is set. */
  url?: string
  /**
   * The cancel_action URL the server sent in the transaction metadata. Paystack only
   * redirects here when the customer taps cancel on the checkout page.
   */
  cancelUrl?: string
  /** Called once when the user closes the page. `completed` is true when the gateway redirected back. */
  onClose: (completed: boolean) => void
  /** Called once the modal has fully dismissed, so the caller can navigate safely. */
  onDismissed?: () => void
}

/** Paystack adds trxref/reference to the callback URL after a payment attempt. */
const CALLBACK_PATTERN = /[?&](trxref|reference)=/
/** The gateway's own cancel link leads to a URL containing "cancel". */
const CANCEL_PATTERN = /cancel/i
/**
 * Hides any element whose only text is "Cancel" (or "Cancel payment"), including on
 * later page changes. Runs in the checkout page; it does not touch the app's own UI.
 */
const HIDE_CANCEL_JS = `(function () {
  var pattern = /^\\s*cancel( payment)?\\s*$/i;
  function hide() {
    var nodes = document.querySelectorAll('a, button, [role="button"], span, div');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.children.length === 0 && pattern.test(el.textContent || '')) {
        var target = el.closest('a, button, [role="button"]') || el;
        target.style.display = 'none';
      }
    }
  }
  hide();
  new MutationObserver(hide).observe(document.documentElement, { childList: true, subtree: true });
})();
true;`

/**
 * In-app payment page. Payment is confirmed by the server (webhook), so the caller
 * should refetch its data after onClose(true) rather than trusting the redirect.
 */
export function CheckoutWebView({
  url,
  cancelUrl,
  onClose,
  onDismissed,
}: CheckoutWebViewProps) {
  const theme = useTheme()
  const scheme = useResolvedScheme()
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
      statusBarTranslucent={false}
      onShow={() => {
        finished.current = false
      }}
      onDismiss={() => onDismissed?.()}
      onRequestClose={() => finish(false)}
    >
      {/* A modal is its own layer, so the root status bar style does not reach it. */}
      <ExpoStatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      {/* Modals on iOS do not always receive the app's safe-area context, so provide it here. */}
      <SafeAreaProvider>
        <CheckoutBody
          url={url}
          bg={theme.bg}
          surface={theme.surface}
          text={theme.text}
          onClose={() => finish(false)}
          onNavigate={(nav) => {
            if (CALLBACK_PATTERN.test(nav)) finish(true)
          }}
          onBlockCancel={() => finish(false)}
          cancelUrl={cancelUrl}
        />
      </SafeAreaProvider>
    </Modal>
  )
}

interface CheckoutBodyProps {
  url?: string
  bg: string
  surface: string
  text: string
  onClose: () => void
  onNavigate: (url: string) => void
  onBlockCancel: () => void
  cancelUrl?: string
}

function CheckoutBody({
  url,
  bg,
  surface,
  text,
  onClose,
  onNavigate,
  onBlockCancel,
  cancelUrl,
}: CheckoutBodyProps) {
  const insets = useSafeAreaInsets()
  // Android modals can draw under the status bar, so use the larger of the two values.
  const top =
    Platform.OS === 'android'
      ? Math.max(insets.top, StatusBar.currentHeight ?? 0)
      : insets.top

  return (
    <View
      style={[
        styles.safeArea,
        { backgroundColor: bg, paddingTop: top, paddingBottom: insets.bottom },
      ]}
    >
      <View style={styles.header}>
        <Pressable
          style={[styles.closeButton, { backgroundColor: surface }]}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close payment"
          hitSlop={12}
        >
          <Icon name="xmark" size={16} tintColor={text} />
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
          // Hides the checkout's own cancel control, so the header X is the only way out.
          injectedJavaScript={HIDE_CANCEL_JS}
          // Stop the cancel page from loading and close the modal instead.
          onShouldStartLoadWithRequest={(req) => {
            const isCancel = cancelUrl
              ? req.url.startsWith(cancelUrl)
              : CANCEL_PATTERN.test(req.url) && !CALLBACK_PATTERN.test(req.url)
            if (isCancel) {
              onBlockCancel()
              return false
            }
            return true
          }}
          onNavigationStateChange={(nav) => onNavigate(nav.url)}
        />
      )}
    </View>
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
