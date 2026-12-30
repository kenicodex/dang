import { PageEnter } from '@/components/ui/PageEnter'
import { Icon } from '@/components/ui/Icon'
import { comingSoon } from '@/components/ui/comingSoon'
import { SwipeTabs } from '@/components/ui/SwipeTabs'
import { useTheme } from '@/hooks/use-theme'
import { FlashList } from '@shopify/flash-list'
import { router } from 'expo-router'
import { useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { ChatEmptyState, ThreadRow } from '@/components/chat'
import { Avatar } from '@/components/ui/Avatar'
import { LoadingState } from '@/components/ui/ContentState'
import { Text } from '@/components/ui/Text'
import {
  toThreadSummary,
  useChatChannels,
  useChatClient,
} from '@/lib/chat/useChat'
import { initialsOf } from '@/lib/initials'
import { useAuthStore } from '@/store/useAuthStore'
import { useUIStore } from '@/store/useUIStore'

type MessagesTab = 'personal' | 'group'

export default function MessagesScreen() {
  const theme = useTheme()
  const user = useAuthStore((s) => s.user)
  const openDrawer = useUIStore((s) => s.openDrawer)
  const firstName = user?.displayName?.split(' ')[0] ?? ''
  const [tab, setTab] = useState<MessagesTab>('personal')

  const { client, userId } = useChatClient()
  const { channels, loading, loadingMore, hasMore, error, reload, loadMore } =
    useChatChannels(client, userId)
  const threads = channels.map((channel) => toThreadSummary(channel, userId))
  const personalThreads = threads.filter((t) => t.kind === 'personal')
  const groupThreads = threads.filter((t) => t.kind === 'group')
  const totalUnread = personalThreads.reduce(
    (sum, t) => sum + (t.unreadCount ?? 0),
    0,
  )

  const openThread = (id: string) => router.push(`/(chat)/thread/${id}`)

  return (
    <PageEnter>
      <SafeAreaView
        style={[
          styles.safeArea,
          { backgroundColor: theme.bg },
          { backgroundColor: theme.bg },
        ]}
        edges={['top']}
      >
        <View style={styles.headerRow}>
          <Pressable
            onPress={openDrawer}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Open menu"
          >
            <Avatar
              uri={user?.avatarUrl}
              initials={initialsOf(firstName)}
              size="sm"
            />
          </Pressable>
          <Text variant="h3" style={styles.title}>
            Messages
          </Text>
          <View
            style={[
              styles.headerActions,
              { backgroundColor: theme.surface },
              { backgroundColor: theme.surface },
            ]}
          >
            <Pressable
              style={styles.headerButton}
              onPress={() => router.push('/(chat)/new')}
            >
              <Icon name="square.and.pencil" size={17} tintColor={theme.text} />
            </Pressable>
            <Pressable
              style={styles.headerButton}
              onPress={() => comingSoon('Chat search')}
              accessibilityRole="button"
              accessibilityLabel="Search chats"
            >
              <Icon name="magnifyingglass" size={17} tintColor={theme.text} />
            </Pressable>
          </View>
        </View>

        <SwipeTabs
          tabs={[
            {
              value: 'personal',
              label: 'Personal',
              badge: totalUnread || undefined,
            },
            { value: 'group', label: 'Group' },
          ]}
          value={tab}
          onChange={setTab}
          style={styles.tabsRow}
          stretch
        >
          {(page) => (
            <FlashList
              data={page === 'personal' ? personalThreads : groupThreads}
              onEndReached={() => {
                if (hasMore) void loadMore()
              }}
              onEndReachedThreshold={0.5}
              ListFooterComponent={
                loadingMore ? (
                  <ActivityIndicator style={{ marginVertical: 16 }} />
                ) : null
              }
              keyExtractor={(thread) => thread.id}
              renderItem={({ item: thread }) => (
                <ThreadRow
                  thread={thread}
                  onPress={() => openThread(thread.id)}
                />
              )}
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              ListEmptyComponent={
                loading ? (
                  <LoadingState variant="list" count={3} />
                ) : error ? (
                  <ChatEmptyState
                    title="Couldn't load your chats"
                    description="Check your connection and reopen this tab."
                    actionLabel="Try again"
                    onAction={reload}
                  />
                ) : (
                  <ChatEmptyState
                    title="Start your message"
                    description={
                      page === 'personal'
                        ? 'Start conversation with other friends.'
                        : 'Make your conversations with divisions or friends more structured and organized'
                    }
                    actionLabel={
                      page === 'personal' ? 'Add New Message' : 'Start Group'
                    }
                    onAction={() =>
                      router.push(
                        page === 'personal'
                          ? '/(chat)/new'
                          : '/(chat)/new?mode=group',
                      )
                    }
                  />
                )
              }
            />
          )}
        </SwipeTabs>
      </SafeAreaView>
    </PageEnter>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  title: {
    fontSize: 20,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    padding: 4,
  },
  headerButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsRow: {
    marginTop: 12,
  },
  content: {
    paddingBottom: 100,
  },
})
