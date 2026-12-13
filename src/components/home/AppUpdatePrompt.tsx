import { useTheme } from '@/hooks/use-theme'
import { useEffect, useRef } from 'react'
import {
  AppState,
  InteractionManager,
  Linking,
  Platform,
  StyleSheet,
  View,
} from 'react-native'
import * as Updates from 'expo-updates'

import { Button } from '@/components/ui/Button'
import { Sheet } from '@/components/ui/Sheet'
import { Text } from '@/components/ui/Text'
import { findAppUpdate } from '@/services/appUpdate'
import { useUIStore } from '@/store/useUIStore'

const CHECK_INTERVAL_MS = 10 * 60_000

/** Checks for app updates on launch and whenever the app comes back to the foreground, and shows them in a bottom sheet. */
export function AppUpdatePrompt() {
  const theme = useTheme()
  const prompt = useUIStore((s) => s.updatePrompt)
  const setPrompt = useUIStore((s) => s.setUpdatePrompt)
  const promptedStoreVersion = useRef<string | null>(null)
  const checking = useRef(false)
  const lastCheckAt = useRef(0)

  useEffect(() => {
    if (Platform.OS === 'web') return

    const check = async () => {
      // Foreground checks are throttled to one per 10 minutes; the first check runs after launch work settles.
      if (
        checking.current ||
        Date.now() - lastCheckAt.current < CHECK_INTERVAL_MS
      )
        return
      checking.current = true
      lastCheckAt.current = Date.now()
      try {
        const found = await findAppUpdate()
        if (!found) return
        if (found.kind === 'store') {
          if (promptedStoreVersion.current === found.info.latestVersion) return
          promptedStoreVersion.current = found.info.latestVersion
        }
        setPrompt(found)
      } catch {
        // Update checks are best-effort; a failed check should never block the app.
      } finally {
        checking.current = false
      }
    }

    const task = InteractionManager.runAfterInteractions(() => {
      check()
    })
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') check()
    })
    return () => {
      task.cancel()
      subscription.remove()
    }
  }, [setPrompt])

  const close = () => setPrompt(null)

  const isOta = prompt?.kind === 'ota'
  const title = isOta ? 'Update ready' : 'Update available'
  const message = isOta
    ? 'A new version of Dang is ready. Restart now to use it.'
    : prompt?.kind === 'store'
      ? `Dang ${prompt.info.latestVersion} is available in the App Store. Update to get the latest features and fixes.`
      : ''

  const onPrimary = () => {
    if (prompt?.kind === 'ota') {
      close()
      Updates.reloadAsync()
    } else if (prompt?.kind === 'store') {
      const url = prompt.info.storeUrl
      close()
      Linking.openURL(url)
    }
  }

  return (
    <Sheet visible={!!prompt} onClose={close} title={title}>
      <View style={styles.body}>
        <Text style={[styles.message, { color: theme.textMuted }]}>
          {message}
        </Text>
        <Button
          title={isOta ? 'Restart' : 'Update'}
          size="lg"
          onPress={onPrimary}
        />
        <Button
          title="Later"
          variant="outline"
          size="lg"
          onPress={close}
          style={styles.later}
        />
      </View>
    </Sheet>
  )
}

const styles = StyleSheet.create({
  body: {
    gap: 12,
    paddingBottom: 8,
  },
  message: {
    lineHeight: 20,
    marginBottom: 4,
  },
  later: {
    alignSelf: 'stretch',
  },
})
