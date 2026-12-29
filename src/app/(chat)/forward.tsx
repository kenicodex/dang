import { router, useLocalSearchParams } from 'expo-router'
import { useMemo, useState } from 'react'
import { FlatList, Pressable, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { BackHeader } from '@/components/ui/BackButton'
import { Text } from '@/components/ui/Text'
import {
  useChatChannels,
  useChatClient,
  toThreadSummary,
} from '@/lib/chat/useChat'
import { useUIStore } from '@/store/useUIStore'
import { useTheme } from '@/hooks/use-theme'

/** Pick a chat to send a shared image into. Opened from the image viewer. */
export default function ForwardImageScreen() {
  const theme = useTheme()
  const { url } = useLocalSearchParams<{ url: string }>()
  const { client, userId } = useChatClient()
  const { channels } = useChatChannels(client, userId)
  const showToast = useUIStore((s) => s.showToast)
  const [sendingId, setSendingId] = useState<string | null>(null)

  const threads = useMemo(
    () =>
      channels.map((ch) => ({
        id: ch.id ?? '',
        title: toThreadSummary(ch, userId).title,
      })),
    [channels, userId],
  )

  const send = async (channelId: string) => {
    if (!client || !url || sendingId) return
    setSendingId(channelId)
    try {
      await client.channel('messaging', channelId).sendMessage({
        message: {
          attachments: [{ type: 'image', image_url: url, custom: {} }],
        },
      })
      showToast('Image sent', 'success')
      router.back()
    } catch {
      showToast('Could not send the image', 'error')
    } finally {
      setSendingId(null)
    }
  }

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.bg }]}
      edges={['top', 'bottom']}
    >
      <BackHeader title="Send to" onBack={() => router.back()} />
      <FlatList
        data={threads}
        keyExtractor={(t) => t.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => send(item.id)}
            disabled={!!sendingId}
            style={[styles.row, { backgroundColor: theme.surface }]}
          >
            <View style={styles.rowText}>
              <Text
                style={[styles.title, { color: theme.text }]}
                numberOfLines={1}
              >
                {item.title}
              </Text>
            </View>
            <Text style={{ color: theme.textMuted }}>
              {sendingId === item.id ? 'Sending…' : 'Send'}
            </Text>
          </Pressable>
        )}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  list: { padding: 16, gap: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 16,
  },
  rowText: { flex: 1, marginRight: 12 },
  title: { fontSize: 16, fontWeight: '600' },
})
