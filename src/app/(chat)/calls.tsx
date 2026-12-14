import { SwipeTabs } from '@/components/ui/SwipeTabs'
import { useTheme } from '@/hooks/use-theme'
import { BackButton } from '@/components/ui/BackButton'
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { router } from 'expo-router'
import { Icon } from '@/components/ui/Icon'
import type { SymbolViewProps } from 'expo-symbols'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Avatar } from '@/components/ui/Avatar'
import { Text } from '@/components/ui/Text'
import { useMemberProfilesByIds } from '@/api/hooks/users.hooks'
import { useCallHistory } from '@/api/hooks/chat.hooks'
import { contactDisplayName } from '@/components/chat'
import { LoadingState } from '@/components/ui/ContentState'
import { colors } from '@/theme/colors'
import { useAuthStore } from '@/store/useAuthStore'
import type { CallKind, CallLogEntry, ChatCallRecord } from '@/types/chat'
import { initialsOf } from '@/lib/initials'

interface CallRow extends CallLogEntry {
  channelId: string
}

function formatDuration(seconds?: number): string {
  if (!seconds || seconds <= 0) return ''
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  const mmss = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return h > 0 ? `${h}:${mmss}` : mmss
}

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime()
  const minutes = Math.floor(diffMs / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return new Date(iso).toLocaleDateString()
}

function toCallRow(record: ChatCallRecord, meId?: string): CallRow {
  const outgoing = record.startedById === meId
  const otherId = outgoing
    ? (record.participantIds?.find((id) => id !== meId) ?? '')
    : (record.startedById ?? '')
  return {
    id: record.id,
    channelId: record.channelId,
    memberId: otherId,
    kind: record.kind ?? 'audio',
    direction: outgoing ? 'outgoing' : 'incoming',
    missed: record.missed ?? (!outgoing && !record.durationSeconds),
    duration: formatDuration(record.durationSeconds),
    timeAgo: timeAgo(record.startedAt),
  }
}

type CallsTab = 'audio' | 'video'

function directionIcon(
  direction: 'incoming' | 'outgoing',
  missed: boolean | undefined,
  theme: ReturnType<typeof useTheme>,
): { icon: SymbolViewProps['name']; color: string } {
  if (missed) return { icon: 'arrow.down.left', color: theme.danger }
  if (direction === 'incoming')
    return { icon: 'arrow.down.left', color: theme.success }
  return { icon: 'arrow.up.right', color: theme.textMuted }
}

export default function CallsScreen() {
  const theme = useTheme()
  const [tab, setTab] = useState<CallsTab>('audio')

  const meId = useAuthStore((s) => s.user?.id)
  const callsQuery = useCallHistory({ limit: 50 })
  const callLog: CallRow[] = (callsQuery.data?.items ?? []).map((record) =>
    toCallRow(record, meId),
  )
  const audioCount = callLog.filter((c) => c.kind === 'audio').length
  const memberProfiles = useMemberProfilesByIds(
    callLog.map((c) => c.memberId).filter((id) => id.length > 0),
  )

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
        <BackButton />
        <Text variant="h3" style={styles.title}>
          Calls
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

      <SwipeTabs
        tabs={[
          { value: 'audio', label: 'Audio Calls', badge: audioCount },
          { value: 'video', label: 'Video calls' },
        ]}
        value={tab}
        onChange={setTab}
        style={styles.tabsRow}
      >
        {(page) => (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            {callsQuery.isLoading ? (
              <LoadingState variant="list" count={3} />
            ) : null}
            {!callsQuery.isLoading &&
            callLog.filter((c) => c.kind === (page as CallKind)).length ===
              0 ? (
              <Text style={[styles.emptyText, { color: theme.textMuted }]}>
                No {page === 'video' ? 'video' : 'audio'} calls yet.
              </Text>
            ) : null}
            {callLog
              .filter((c) => c.kind === (page as CallKind))
              .map((entry) => {
                const member = memberProfiles.get(entry.memberId)
                const { icon, color } = directionIcon(
                  entry.direction,
                  entry.missed,
                  theme,
                )
                return (
                  <View
                    key={entry.id}
                    style={[styles.row, { borderBottomColor: theme.borderAlt }]}
                  >
                    <View style={styles.avatarWrap}>
                      <Avatar
                        uri={member?.avatarUrl}
                        initials={initialsOf(member?.displayName) ?? '??'}
                        size="lg"
                      />
                      <View
                        style={[
                          styles.onlineDot,
                          {
                            backgroundColor: theme.success,
                            borderColor: theme.bg,
                          },
                        ]}
                      />
                    </View>

                    <View style={styles.info}>
                      <Text style={[styles.name, { color: theme.text }]}>
                        {member
                          ? contactDisplayName(member.id, member.displayName)
                          : ''}
                      </Text>
                      <View style={styles.metaRow}>
                        <Icon name={icon} size={11} tintColor={color} />
                        <Text
                          style={[
                            [styles.timeAgo, { color: theme.textSoft }],
                            entry.missed && [
                              styles.timeAgoMissed,
                              { color: theme.danger },
                            ],
                          ]}
                        >
                          {entry.timeAgo}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.right}>
                      <Text
                        style={[styles.duration, { color: theme.textSoft }]}
                      >
                        {entry.duration}
                      </Text>
                      <Pressable
                        hitSlop={8}
                        accessibilityRole="button"
                        accessibilityLabel="Call back"
                        onPress={() =>
                          router.push(
                            `/(chat)/call/${entry.channelId}?kind=${entry.kind}&mode=start`,
                          )
                        }
                      >
                        <Icon
                          name={
                            entry.kind === 'video' ? 'video.fill' : 'phone.fill'
                          }
                          size={16}
                          tintColor={colors.light.secondary[500]}
                        />
                      </Pressable>
                    </View>
                  </View>
                )
              })}
          </ScrollView>
        )}
      </SwipeTabs>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  emptyText: {
    textAlign: 'center',
    marginTop: 40,
    fontSize: 14,
  },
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  avatarWrap: {
    position: 'relative',
  },
  onlineDot: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
  },
  info: {
    flex: 1,
    gap: 3,
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  timeAgo: {
    fontSize: 12,
  },
  timeAgoMissed: {},
  right: {
    alignItems: 'flex-end',
    gap: 6,
  },
  duration: {
    fontSize: 12,
  },
})
