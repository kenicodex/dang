import { useEffect, useRef } from 'react'
import { Alert, AppState, Linking, Platform } from 'react-native'
import * as Updates from 'expo-updates'

import { checkStoreUpdate, downloadOtaUpdate } from '@/services/appUpdate'

/** Checks for app updates on launch and whenever the app comes back to the foreground. */
export function AppUpdatePrompt() {
  const promptedStoreVersion = useRef<string | null>(null)
  const checking = useRef(false)

  useEffect(() => {
    if (Platform.OS === 'web') return

    const check = async () => {
      if (checking.current) return
      checking.current = true
      try {
        const otaReady = await downloadOtaUpdate()
        if (otaReady) {
          Alert.alert('Update ready', 'A new version of Dang is ready. Restart now to use it.', [
            { text: 'Later', style: 'cancel' },
            { text: 'Restart', onPress: () => Updates.reloadAsync() },
          ])
          return
        }

        const storeUpdate = await checkStoreUpdate()
        if (storeUpdate && promptedStoreVersion.current !== storeUpdate.latestVersion) {
          promptedStoreVersion.current = storeUpdate.latestVersion
          Alert.alert(
            'Update available',
            `Dang ${storeUpdate.latestVersion} is available in the App Store. Update to get the latest features and fixes.`,
            [
              { text: 'Later', style: 'cancel' },
              { text: 'Update', onPress: () => Linking.openURL(storeUpdate.storeUrl) },
            ],
          )
        }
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
  }, [])

  return null
}
