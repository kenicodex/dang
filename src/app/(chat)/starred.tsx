import { FlashList } from '@shopify/flash-list'
import { router } from 'expo-router'
import { useMemo } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useStarredChats } from '@/api/hooks/chat.hooks'
import { ChatEmptyState, ThreadRow } from '@/components/chat'
import { LoadingState } from '@/components/ui/ContentState'
import { Icon } from '@/components/ui/Icon'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'
import type { ChatThreadSummary } from '@/types/chat'

export default function StarredChatsScreen() {
  const theme = useTheme()
  const starred = useStarredChats()

  const threads = useMemo<ChatThreadSummary[]>(
    () =>
      (starred.data ?? []).map((chat) => ({
        id: chat.channelId,
        kind: chat.kind ?? 'personal',
        title: chat.title ?? 'Chat',
        avatarUrl: chat.avatarUrl,
        preview: '',
        time: '',
      })),
    [starred.data],
  )

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.bg }]}
      edges={['top']}
    >
      <View style={styles.navRow}>
        <Pressable
          style={[styles.iconButton, { backgroundColor: theme.surface }]}
          onPress={() => router.back()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Icon name="chevron.left" size={18} tintColor={theme.text} />
        </Pressable>
        <Text variant="h3" style={styles.navTitle}>
          Starred
        </Text>
        <View style={styles.navSpacer} />
      </View>

      {starred.isLoading ? (
        <View style={styles.loading}>
          <LoadingState variant="list" count={3} />
        </View>
      ) : (
        <FlashList
          data={threads}
          keyExtractor={(thread) => thread.id}
          renderItem={({ item }) => (
            <ThreadRow
              thread={item}
              onPress={() => router.push(`/(chat)/thread/${item.id}`)}
            />
          )}
          contentContainerStyle={styles.content}
          ListEmptyComponent={
            <ChatEmptyState
              title="No starred chats"
              description="Star a chat from its profile to keep it close at hand."
              actionLabel="Back to messages"
              onAction={() => router.back()}
            />
          }
        />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  navTitle: {
    fontSize: 18,
  },
  navSpacer: {
    width: 36,
    height: 36,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loading: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 40,
  },
})
