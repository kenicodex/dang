import { FlashList } from '@shopify/flash-list'
import { useTheme } from '@/hooks/use-theme'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { router } from 'expo-router'
import { Icon } from '@/components/ui/Icon'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Avatar } from '@/components/ui/Avatar'
import { Text } from '@/components/ui/Text'
import { Tabs } from '@/components/ui'
import { ThreadRow, ChatEmptyState } from '@/components/chat'
import type { ChatThreadSummary } from '@/types/chat'
import { useAuthStore } from '@/store/useAuthStore'
import { useUIStore } from '@/store/useUIStore'
import { initialsOf } from '@/lib/initials'

type MessagesTab = 'personal' | 'group'

export default function MessagesScreen() {
  const theme = useTheme()
  const user = useAuthStore((s) => s.user)
  const openDrawer = useUIStore((s) => s.openDrawer)
  const firstName = user?.displayName?.split(' ')[0] ?? ''
  const [tab, setTab] = useState<MessagesTab>('personal')

  // No API endpoint yet for chat threads.
  const personalThreads: ChatThreadSummary[] = []
  const groupThreads: ChatThreadSummary[] = []
  const threads = tab === 'personal' ? personalThreads : groupThreads
  const totalUnread = personalThreads.reduce(
    (sum, t) => sum + (t.unreadCount ?? 0),
    0,
  )

  const openThread = (id: string) => router.push(`/(chat)/thread/${id}`)

  return (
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
            onPress={() => router.push('/(chat)/new')}
          >
            <Icon name="magnifyingglass" size={17} tintColor={theme.text} />
          </Pressable>
        </View>
      </View>

      <Tabs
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
      />

      <FlashList
        data={threads}
        keyExtractor={(thread) => thread.id}
        renderItem={({ item: thread }) => (
          <ThreadRow thread={thread} onPress={() => openThread(thread.id)} />
        )}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <ChatEmptyState
            title="Start your message"
            description={
              tab === 'personal'
                ? 'Start conversation with other friends.'
                : 'Make your conversations with divisions or friends more structured and organized'
            }
            actionLabel={tab === 'personal' ? 'Add New Message' : 'Start Group'}
            onAction={() => router.push('/(chat)/new')}
          />
        }
      />
    </SafeAreaView>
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
    paddingHorizontal: 20,
    marginTop: 16,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 100,
  },
})
