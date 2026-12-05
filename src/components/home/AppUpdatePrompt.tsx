import { useEffect, useRef } from 'react'
import { AppState, Linking, Platform, StyleSheet, View } from 'react-native'
import * as Updates from 'expo-updates'

import { Button } from '@/components/ui/Button'
import { Sheet } from '@/components/ui/Sheet'
import { Text } from '@/components/ui/Text'
import { findAppUpdate } from '@/services/appUpdate'
import { useUIStore } from '@/store/useUIStore'
import { colors } from '@/theme/colors'

/** Checks for app updates on launch and whenever the app comes back to the foreground, and shows them in a bottom sheet. */
export function AppUpdatePrompt() {
  const prompt = useUIStore(s => s.updatePrompt)
  const setPrompt = useUIStore(s => s.setUpdatePrompt)
  const promptedStoreVersion = useRef<string | null>(null)
  const checking = useRef(false)

  useEffect(() => {
    if (Platform.OS === 'web') return

    const check = async () => {
      if (checking.current) return
      checking.current = true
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

    check()
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') check()
    })
    return () => subscription.remove()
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
        <Text style={styles.message}>{message}</Text>
        <Button title={isOta ? 'Restart' : 'Update'} size="lg" onPress={onPrimary} />
        <Button title="Later" variant="outline" size="lg" onPress={close} style={styles.later} />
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
    color: colors.light.textMuted,
    lineHeight: 20,
    marginBottom: 4,
  },
  later: {
    alignSelf: 'stretch',
  },
})
