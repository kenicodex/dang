import { comingSoon } from '@/components/ui/comingSoon'
import { useTheme } from '@/hooks/use-theme'
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { Icon } from '@/components/ui/Icon'
import type { SymbolViewProps } from 'expo-symbols'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Avatar } from '@/components/ui/Avatar'
import { Text } from '@/components/ui/Text'
import { LoadingState } from '@/components/ui/ContentState'
import { useMemberProfile } from '@/api/hooks/users.hooks'
import {
  useStarChat,
  useStarredChats,
  useStartDirectMessage,
} from '@/api/hooks/chat.hooks'
import { useChatClient, useChatThread } from '@/lib/chat/useChat'
import { useUIStore } from '@/store/useUIStore'
import { colors } from '@/theme/colors'
import { initialsOf } from '@/lib/initials'

// The API sends joinedAt as an ISO string, so accept either form and
// fall back to the current date when it is missing or unparseable.
function formatJoined(value: Date | string | null | undefined) {
  const date = value ? new Date(value) : new Date()
  const safe = Number.isNaN(date.getTime()) ? new Date() : date
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
  }).format(safe)
}

const QUICK_ACTIONS: { icon: SymbolViewProps['name']; label: string }[] = [
  { icon: 'person', label: 'Profile' },
  { icon: 'magnifyingglass', label: 'Search' },
  { icon: 'star', label: 'Star' },
  { icon: 'bell.slash', label: 'Mute' },
  { icon: 'clock.arrow.circlepath', label: 'Call history' },
]

const PERSONAL_MEDIA_ROWS: {
  icon: SymbolViewProps['name']
  label: string
  description: string
  tab: string
}[] = [
  {
    icon: 'photo.on.rectangle',
    label: 'Gallery',
    description: 'View Images',
    tab: 'gallery',
  },
  {
    icon: 'doc.text',
    label: 'Docs',
    description: 'View images and videos',
    tab: 'docs',
  },
  {
    icon: 'link',
    label: 'Links',
    description: 'View images and videos',
    tab: 'links',
  },
]

const GROUP_MEDIA_ROWS: {
  icon: SymbolViewProps['name']
  label: string
  description: string
  tab: string
}[] = [
  ...PERSONAL_MEDIA_ROWS,
  {
    icon: 'calendar',
    label: 'Events',
    description: 'Manage events and conferences online',
    tab: 'events',
  },
]

export default function ChatProfileScreen() {
  const theme = useTheme()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { client, userId } = useChatClient()
  const { thread, roster, loading } = useChatThread(client, id, userId)
  const isGroup = thread?.kind === 'group'
  const otherMemberId = !isGroup ? thread?.memberId : undefined
  const member = useMemberProfile(otherMemberId ?? '', !!otherMemberId).data
  const starredQuery = useStarredChats()
  const isStarred = (starredQuery.data ?? []).some((c) => c.channelId === id)
  const starChat = useStarChat()
  const startDirectMessage = useStartDirectMessage()
  const showToast = useUIStore((s) => s.showToast)
  const [showAllMembers, setShowAllMembers] = useState(false)
  const visibleRoster = showAllMembers ? roster : roster.slice(0, 5)
  const remainingCount = Math.max(
    (thread?.memberCount ?? roster.length) - roster.length,
    0,
  )

  if (!thread) {
    return (
      <SafeAreaView
        style={[
          styles.safeArea,
          { backgroundColor: theme.bg },
          { backgroundColor: theme.bg },
        ]}
        edges={['top']}
      >
        {loading ? (
          <LoadingState variant="list" count={2} />
        ) : (
          <Text style={[styles.emptyRoute, { color: theme.textMuted }]}>
            This conversation is no longer available.
          </Text>
        )}
      </SafeAreaView>
    )
  }

  const mediaRows = isGroup ? GROUP_MEDIA_ROWS : PERSONAL_MEDIA_ROWS
  const bio = isGroup ? thread.circle?.bio : member?.bio

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: theme.bg },
        { backgroundColor: theme.bg },
      ]}
      edges={['top']}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View
          style={[
            styles.topCard,
            { backgroundColor: theme.surfaceAlt },
            { backgroundColor: theme.surfaceAlt },
          ]}
        >
          <Icon
            name="waveform"
            size={140}
            tintColor="rgba(0,0,0,0.03)"
            style={styles.watermark}
          />

          <View style={styles.navRow}>
            <Pressable
              style={[
                styles.iconButton,
                { backgroundColor: theme.bg },
                { backgroundColor: theme.bg },
              ]}
              onPress={() => router.back()}
              hitSlop={8}
            >
              <Icon name="chevron.left" size={18} tintColor={theme.text} />
            </Pressable>
            <Text variant="h3" style={styles.navTitle}>
              {isGroup ? 'Group info' : 'Profile'}
            </Text>
            <View
              style={[
                styles.callButtons,
                { backgroundColor: theme.bg },
                { backgroundColor: theme.bg },
              ]}
            >
              <Pressable
                style={styles.callButton}
                onPress={() =>
                  router.push(`/(chat)/call/${thread.id}?kind=video`)
                }
                hitSlop={6}
              >
                <Icon name="video.fill" size={15} tintColor={theme.text} />
              </Pressable>
              <Pressable
                style={styles.callButton}
                onPress={() =>
                  router.push(`/(chat)/call/${thread.id}?kind=audio`)
                }
                hitSlop={6}
              >
                <Icon name="phone.fill" size={15} tintColor={theme.text} />
              </Pressable>
            </View>
          </View>

          {isGroup && thread.memberAvatars ? (
            <View style={styles.groupAvatarStack}>
              {thread.memberAvatars.slice(0, 3).map((uri, i) => (
                <View
                  key={uri + i}
                  style={[
                    styles.groupAvatarWrap,
                    i > 0 && styles.groupAvatarOverlap,
                  ]}
                >
                  <Avatar uri={uri} size="lg" />
                  {i === thread.memberAvatars!.length - 1 &&
                    thread.isOnline && (
                      <View
                        style={[
                          styles.groupAvatarOnlineDot,
                          { backgroundColor: theme.success },
                        ]}
                      />
                    )}
                </View>
              ))}
            </View>
          ) : (
            <Avatar
              uri={thread.avatarUrl}
              initials={initialsOf(thread.title)}
              size="xl"
            />
          )}

          <Text variant="h2" style={styles.name}>
            {thread.title}
          </Text>
          {!!bio && (
            <Text style={[styles.bio, { color: theme.textMuted }]}>
              <Text style={[styles.bioLabel, { color: theme.success }]}>
                About
              </Text>{' '}
              · {bio}
            </Text>
          )}

          {isGroup ? (
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={[styles.statNumber, { color: theme.text }]}>
                  {thread.memberCount}
                </Text>
                <Text style={[styles.statLabel, { color: theme.textMuted }]}>
                  Members
                </Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statNumber, { color: theme.text }]}>
                  {thread.activeCount}
                </Text>
                <Text style={[styles.statLabel, { color: theme.textMuted }]}>
                  Online
                </Text>
              </View>
            </View>
          ) : (
            <View style={styles.actionsRow}>
              {QUICK_ACTIONS.map((action) => (
                <Pressable
                  key={action.label}
                  style={styles.actionItem}
                  onPress={() => {
                    switch (action.label) {
                      case 'Call history':
                        router.push('/(chat)/calls')
                        return
                      case 'Profile':
                        if (otherMemberId)
                          router.push(`/(community)/profile/${otherMemberId}`)
                        return
                      case 'Star':
                        starChat.mutate(
                          { channelId: thread.id, starred: !isStarred },
                          {
                            onError: () =>
                              showToast("Couldn't update the star.", 'error'),
                          },
                        )
                        return
                      default:
                        comingSoon(action.label)
                    }
                  }}
                >
                  <Icon name={action.icon} size={20} tintColor={theme.text} />
                  <Text style={[styles.actionLabel, { color: theme.textAlt }]}>
                    {action.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>

        <View style={styles.body}>
          <Text variant="label" style={styles.sectionLabel}>
            Media
          </Text>
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surfaceAlt },
              { backgroundColor: theme.surfaceAlt },
            ]}
          >
            {mediaRows.map((row, i) => (
              <Pressable
                key={row.label}
                style={[
                  styles.row,
                  i > 0 && [
                    styles.rowDivider,
                    { borderTopColor: theme.border },
                  ],
                ]}
                onPress={() =>
                  router.push(`/(chat)/media/${thread.id}?tab=${row.tab}`)
                }
              >
                <View style={styles.rowIconWrap}>
                  <Icon
                    name={row.icon}
                    size={16}
                    tintColor={colors.light.primary[500]}
                  />
                </View>
                <View style={styles.rowInfo}>
                  <Text style={[styles.rowLabel, { color: theme.text }]}>
                    {row.label}
                  </Text>
                  <Text
                    style={[styles.rowDescription, { color: theme.textMuted }]}
                  >
                    {row.description}
                  </Text>
                </View>
                <Icon
                  name="chevron.right"
                  size={14}
                  tintColor={theme.textSoft}
                />
              </Pressable>
            ))}
          </View>

          {isGroup && (
            <View
              style={[
                styles.card,
                { backgroundColor: theme.surfaceAlt },
                { backgroundColor: theme.surfaceAlt },
              ]}
            >
              <Pressable
                style={styles.row}
                accessibilityRole="button"
                onPress={() => router.push(`/(chat)/group/${thread.id}`)}
              >
                <View style={styles.rowIconWrap}>
                  <Icon
                    name="gearshape"
                    size={16}
                    tintColor={colors.light.primary[500]}
                  />
                </View>
                <View style={styles.rowInfo}>
                  <Text style={[styles.rowLabel, { color: theme.text }]}>
                    Group info
                  </Text>
                  <Text
                    style={[styles.rowDescription, { color: theme.textMuted }]}
                  >
                    Name, invite link, members and leaving
                  </Text>
                </View>
              </Pressable>
            </View>
          )}

          {isGroup && roster.length > 0 && (
            <>
              <Text
                variant="label"
                style={[styles.sectionLabel, styles.sectionLabelSpaced]}
              >
                Members
              </Text>
              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.surfaceAlt },
                  { backgroundColor: theme.surfaceAlt },
                ]}
              >
                {visibleRoster.map((entry, i) => (
                  <View
                    key={entry.memberId}
                    style={[
                      styles.memberRow,
                      i > 0 && [
                        styles.rowDivider,
                        { borderTopColor: theme.border },
                      ],
                    ]}
                  >
                    <Avatar
                      uri={entry.avatarUrl}
                      initials={initialsOf(entry.name)}
                      size="md"
                    />
                    <View style={styles.rowInfo}>
                      <Text style={[styles.rowLabel, { color: theme.text }]}>
                        {entry.name}
                      </Text>
                      {!!entry.role && (
                        <Text
                          style={[
                            styles.rowDescription,
                            { color: theme.textMuted },
                          ]}
                        >
                          {entry.role}
                        </Text>
                      )}
                    </View>
                    <Pressable
                      hitSlop={6}
                      style={styles.memberActionButton}
                      accessibilityRole="button"
                      accessibilityLabel="Message member"
                      onPress={() =>
                        startDirectMessage.mutate(entry.memberId, {
                          onSuccess: (channel) =>
                            router.push(`/(chat)/thread/${channel.channelId}`),
                          onError: () =>
                            showToast("Couldn't start that chat.", 'error'),
                        })
                      }
                    >
                      <Icon
                        name="bubble.left"
                        size={15}
                        tintColor={theme.textMuted}
                      />
                    </Pressable>
                    <Pressable
                      hitSlop={6}
                      style={styles.memberActionButton}
                      accessibilityRole="button"
                      accessibilityLabel="Add member"
                      onPress={() =>
                        router.push(`/(chat)/new?mode=group&addTo=${thread.id}`)
                      }
                    >
                      <Icon
                        name="person.badge.plus"
                        size={15}
                        tintColor={theme.textMuted}
                      />
                    </Pressable>
                  </View>
                ))}
                {!showAllMembers && remainingCount > 0 && (
                  <Pressable
                    style={[
                      styles.viewAllRow,
                      { borderTopColor: theme.border },
                    ]}
                    onPress={() => setShowAllMembers(true)}
                  >
                    <Text style={styles.viewAllText}>
                      (View All) {remainingCount} Members
                    </Text>
                  </Pressable>
                )}
              </View>
            </>
          )}

          {!isGroup && (
            <>
              <Text
                variant="label"
                style={[styles.sectionLabel, styles.sectionLabelSpaced]}
              >
                Account Actions
              </Text>
              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.surfaceAlt },
                  { backgroundColor: theme.surfaceAlt },
                ]}
              >
                <Pressable
                  style={styles.row}
                  accessibilityRole="button"
                  onPress={() => comingSoon('Blocking')}
                >
                  <View
                    style={[
                      styles.rowIconWrap,
                      [
                        styles.rowIconWrapWarning,
                        { backgroundColor: theme.warningSoft },
                      ],
                    ]}
                  >
                    <Icon
                      name="hand.raised.slash"
                      size={16}
                      tintColor={theme.warning}
                    />
                  </View>
                  <Text
                    style={[styles.rowLabelWarning, { color: theme.warning }]}
                  >
                    Block {thread.title.split(' ')[0]}
                  </Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.row,
                    [styles.rowDivider, { borderTopColor: theme.border }],
                  ]}
                  onPress={() => router.replace('/chat')}
                >
                  <View
                    style={[
                      styles.rowIconWrap,
                      [
                        styles.rowIconWrapDanger,
                        { backgroundColor: theme.dangerSoft },
                      ],
                    ]}
                  >
                    <Icon name="trash" size={16} tintColor={theme.danger} />
                  </View>
                  <Text
                    style={[styles.rowLabelDanger, { color: theme.danger }]}
                  >
                    Delete Conversation
                  </Text>
                </Pressable>
              </View>
            </>
          )}

          <Text style={[styles.footer, { color: theme.textSoft }]}>
            Member since {formatJoined(member?.joinedAt)} · Dang v1.0
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  emptyRoute: {
    padding: 20,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  topCard: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: 'hidden',
  },
  watermark: {
    position: 'absolute',
    top: -20,
    left: -30,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
    paddingTop: 8,
    marginBottom: 16,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitle: {
    fontSize: 18,
  },
  callButtons: {
    flexDirection: 'row',
    gap: 8,
    borderRadius: 999,
    padding: 4,
  },
  callButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupAvatarStack: {
    flexDirection: 'row',
  },
  groupAvatarWrap: {
    position: 'relative',
  },
  groupAvatarOverlap: {
    marginLeft: -18,
  },
  groupAvatarOnlineDot: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.light.surfaceAlt,
  },
  name: {
    fontSize: 22,
    marginTop: 12,
  },
  bio: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: 24,
  },
  bioLabel: {
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 40,
    marginTop: 18,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 18,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 12,
    marginTop: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignSelf: 'stretch',
    marginTop: 20,
  },
  actionItem: {
    alignItems: 'center',
    gap: 6,
  },
  actionLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  sectionLabel: {
    marginBottom: 8,
  },
  sectionLabelSpaced: {
    marginTop: 24,
  },
  card: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
  },
  memberActionButton: {
    padding: 4,
  },
  viewAllRow: {
    paddingVertical: 14,
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  viewAllText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.light.primary[500],
  },
  rowDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  rowIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.light.primary[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowIconWrapWarning: {},
  rowIconWrapDanger: {},
  rowInfo: {
    flex: 1,
    gap: 1,
  },
  rowLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
  rowDescription: {
    fontSize: 12,
  },
  rowLabelWarning: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
  },
  rowLabelDanger: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
  },
  footer: {
    textAlign: 'center',
    fontSize: 12,
    marginTop: 28,
  },
})
