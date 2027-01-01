import { useEffect, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'

import { getCurrentPushToken } from '@/lib/push/pushService'

/**
 * Development only: shows this device's FCM push token on the home screen so it can be
 * checked without a console. Renders nothing in production builds.
 */
export function PushTokenDebug() {
  const [token, setToken] = useState<string | null>(null)

  useEffect(() => {
    if (!__DEV__) return
    const timer = setInterval(() => setToken(getCurrentPushToken()), 1000)
    return () => clearInterval(timer)
  }, [])

  if (!__DEV__) return null

  return (
    <View style={styles.box}>
      <Text style={styles.label}>
        {token
          ? 'FCM push token (dev):'
          : 'No push token yet (permission denied or not registered)'}
      </Text>
      {token ? (
        <Text selectable style={styles.token}>
          {token}
        </Text>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  box: {
    margin: 12,
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#FFF4CC',
  },
  label: { fontSize: 12, fontWeight: '600', color: '#5C4A00' },
  token: { fontSize: 11, color: '#000', marginTop: 4 },
})
