import { useEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Text } from '@/components/ui/Text'
import { startRingtone, stopRingtone } from '@/lib/calls/ringtone'
import { initialsOf } from '@/lib/initials'

/** How long the call rings before it is dismissed on its own. */
const RING_SECONDS = 45

/** Full-screen incoming call. Rings with the call ringtone until answered, declined or timed out. */
export default function IncomingCallScreen() {
  const router = useRouter()
  const { channelId, kind, callerName } = useLocalSearchParams<{
    channelId: string
    callId?: string
    kind?: string
    callerName?: string
  }>()
  const callKind = kind === 'video' ? 'video' : 'audio'
  const name = callerName?.trim() || 'Sister'

  useEffect(() => {
    startRingtone(callKind).catch(() => undefined)
    const timeout = setTimeout(() => {
      stopRingtone()
      if (router.canGoBack()) router.back()
    }, RING_SECONDS * 1000)
    return () => {
      clearTimeout(timeout)
      stopRingtone()
    }
  }, [callKind, router])

  const answer = () => {
    stopRingtone()
    // Joins the call that is already ringing, so the caller's room is reused.
    router.replace(
      `/(chat)/call/${encodeURIComponent(channelId ?? '')}?kind=${callKind}&mode=join`,
    )
  }

  const decline = () => {
    stopRingtone()
    if (router.canGoBack()) router.back()
  }

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.top}>
        <Text variant="caption" style={styles.kind}>
          Incoming {callKind === 'video' ? 'video' : 'voice'} call
        </Text>
        <Avatar initials={initialsOf(name)} size="xl" ring />
        <Text variant="h2" style={styles.name}>
          {name}
        </Text>
      </View>
      <View style={styles.actions}>
        <Button title="Decline" variant="outline" onPress={decline} />
        <Button
          title={callKind === 'video' ? 'Answer with video' : 'Answer'}
          onPress={answer}
        />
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
