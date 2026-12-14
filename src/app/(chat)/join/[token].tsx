import { useEffect, useRef } from 'react'
import { StyleSheet, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useJoinGroupByToken } from '@/api/hooks/chat.hooks'
import { ApiError } from '@/api/client'
import { Button } from '@/components/ui/Button'
import { LoadingState } from '@/components/ui/ContentState'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'

/** Opened from a group invite link. Joins the group, then opens its chat. */
export default function JoinGroupScreen() {
  const theme = useTheme()
  const { token } = useLocalSearchParams<{ token: string }>()
  const join = useJoinGroupByToken()
  const attempted = useRef(false)

  useEffect(() => {
    if (!token || attempted.current) return
    attempted.current = true
    join.mutate(token, {
      onSuccess: (channel) =>
        router.replace(`/(chat)/thread/${channel.channelId}`),
    })
  }, [token, join])

  const failed = join.isError
  const message =
    join.error instanceof ApiError
      ? join.error.message
      : "This invite link didn't work. It may have been reset or turned off."

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.bg }]}>
      <View style={styles.body}>
        {failed ? (
          <>
            <Text variant="h3" style={styles.title}>
              Couldn&apos;t join the group
            </Text>
            <Text style={[styles.message, { color: theme.textMuted }]}>
              {message}
            </Text>
            <Button
              title="Back to messages"
              onPress={() => router.replace('/(tabs)/chat')}
            />
          </>
        ) : (
          <LoadingState variant="list" count={1} />
        )}
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  body: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    gap: 12,
  },
  title: {
    textAlign: 'center',
  },
  message: {
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
})
