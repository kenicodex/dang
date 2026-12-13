import { comingSoon } from '@/components/ui/comingSoon'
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
import { Tabs } from '@/components/ui'
import { useMemberProfilesByIds } from '@/api/hooks/users.hooks'
import { contactDisplayName } from '@/components/chat'
import { colors } from '@/theme/colors'
import type { CallKind, CallLogEntry } from '@/types/chat'
import { initialsOf } from '@/lib/initials'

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

  // No API endpoint yet.
  const callLog: CallLogEntry[] = []
  const entries = callLog.filter((c) => c.kind === (tab as CallKind))
  const audioCount = callLog.filter((c) => c.kind === 'audio').length
  const memberProfiles = useMemberProfilesByIds(callLog.map((c) => c.memberId))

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

      <Tabs
        tabs={[
          { value: 'audio', label: 'Audio Calls', badge: audioCount },
          { value: 'video', label: 'Video calls' },
        ]}
        value={tab}
        onChange={setTab}
        style={styles.tabsRow}
      />

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {entries.map((entry) => {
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
                    { backgroundColor: theme.success, borderColor: theme.bg },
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
                <Text style={[styles.duration, { color: theme.textSoft }]}>
                  {entry.duration}
                </Text>
                <Pressable
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Call back"
                  onPress={() => comingSoon('Calling back')}
                >
                  <Icon
                    name={entry.kind === 'video' ? 'video.fill' : 'phone.fill'}
                    size={16}
                    tintColor={colors.light.secondary[500]}
                  />
                </Pressable>
              </View>
            </View>
          )
        })}
      </ScrollView>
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
