import { useEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Text } from '@/components/ui/Text'
import { startRingtone, stopRingtone } from '@/lib/calls/ringtone'
import { initialsOf } from '@/lib/initials'
import { liveRoute, parseLive } from '@/lib/push/payload'

/** How long the ring lasts before the screen closes on its own. */
const RING_SECONDS = 45

const KIND_LABEL = {
  space: 'Live room',
  event: 'Live event',
  learning: 'Live session',
} as const

/** Full-screen ring for a live room, event livestream or learning session that has started. */
export default function IncomingLiveScreen() {
  const router = useRouter()
  const params = useLocalSearchParams<{
    liveKind?: string
    liveId?: string
    spaceId?: string
    title?: string
    hostName?: string
  }>()
  const live = parseLive({
    type: 'live.incoming',
    liveKind: params.liveKind ?? '',
    liveId: params.liveId ?? '',
    spaceId: params.spaceId ?? '',
    title: params.title ?? '',
    hostName: params.hostName ?? '',
  })
  const label = live ? KIND_LABEL[live.liveKind] : 'Live now'
  const title = live?.title ?? 'Live now'
  const hostName = live?.hostName ?? 'Your community'

  useEffect(() => {
    startRingtone('audio').catch(() => undefined)
    const timeout = setTimeout(() => {
      stopRingtone()
      if (router.canGoBack()) router.back()
    }, RING_SECONDS * 1000)
    return () => {
      clearTimeout(timeout)
      stopRingtone()
    }
  }, [router])

  const join = () => {
    stopRingtone()
    if (!live) {
      if (router.canGoBack()) router.back()
      return
    }
    router.replace(liveRoute(live) as never)
  }

  const dismiss = () => {
    stopRingtone()
    if (router.canGoBack()) router.back()
  }

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.top}>
        <Text variant="caption" style={styles.kind}>
          {label} is live
        </Text>
        <Avatar initials={initialsOf(hostName)} size="xl" ring />
        <Text variant="h2" style={styles.name}>
          {title}
        </Text>
        <Text variant="caption" style={styles.kind}>
          Hosted by {hostName}
        </Text>
      </View>
      <View style={styles.actions}>
        <Button title="Dismiss" variant="outline" onPress={dismiss} />
        <Button title="Join now" onPress={join} disabled={!live} />
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'space-between',
    padding: 24,
    backgroundColor: '#15131F',
  },
  top: {
    alignItems: 'center',
    gap: 16,
    marginTop: 80,
  },
  kind: {
    color: '#CFC9FF',
    textAlign: 'center',
  },
  name: {
    color: '#FFFFFF',
    textAlign: 'center',
  },
  actions: {
    gap: 12,
    marginBottom: 24,
  },
})
