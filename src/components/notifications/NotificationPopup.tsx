import { useEffect } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useMarkNotificationRead } from '@/api/hooks/notifications.hooks'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'
import { routeForNotification } from '@/lib/notificationRoute'
import { useNotificationPopupStore } from '@/store/useNotificationPopupStore'

/** How long the banner stays on screen before it hides itself. */
const AUTO_HIDE_MS = 5000

/**
 * A tappable banner for a new notification that arrived while the app is open.
 * Tapping it opens the notification's screen and marks it read.
 */
export function NotificationPopup() {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  const current = useNotificationPopupStore((s) => s.current)
  const dismiss = useNotificationPopupStore((s) => s.dismiss)
  const markRead = useMarkNotificationRead()

  useEffect(() => {
    if (!current) return
    const timer = setTimeout(dismiss, AUTO_HIDE_MS)
    return () => clearTimeout(timer)
  }, [current, dismiss])

  if (!current) return null

  const onPress = () => {
    dismiss()
    if (!current.isRead && !current.read) markRead.mutate(current.id)
    const route = routeForNotification(current)
    if (route) router.push(route as Parameters<typeof router.push>[0])
  }

  const actor = current.actor?.displayName ?? current.actorName
  const title = current.title?.trim() || 'New notification'

  return (
    <View
      pointerEvents="box-none"
      style={[styles.container, { top: insets.top + 8 }]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title}. ${current.body ?? ''}`}
        onPress={onPress}
        style={[
          styles.banner,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <View style={styles.textWrap}>
          {actor ? (
            <Text
              style={[styles.actor, { color: theme.text }]}
              numberOfLines={1}
            >
              {actor}
            </Text>
          ) : null}
          <Text
            style={[styles.title, { color: theme.textAlt }]}
            numberOfLines={2}
          >
            {title}
          </Text>
          {current.body ? (
            <Text
              style={[styles.body, { color: theme.textMuted }]}
              numberOfLines={2}
            >
              {current.body}
            </Text>
          ) : null}
        </View>
        <Pressable onPress={dismiss} hitSlop={10} accessibilityLabel="Dismiss">
          <Text style={[styles.close, { color: theme.textMuted }]}>✕</Text>
        </Pressable>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 9998,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
  actor: {
    fontSize: 13,
    fontWeight: '700',
  },
  title: {
    fontSize: 14,
    lineHeight: 19,
  },
  body: {
    fontSize: 13,
    lineHeight: 18,
  },
  close: {
    fontSize: 14,
    paddingTop: 2,
  },
})
