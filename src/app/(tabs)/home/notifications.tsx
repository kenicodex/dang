import { comingSoon } from '@/components/ui/comingSoon'
import { useTheme } from '@/hooks/use-theme'
import { useMemo, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { router } from 'expo-router'
import { Icon } from '@/components/ui/Icon'
import type { SymbolViewProps } from 'expo-symbols'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Tabs } from '@/components/ui/Tabs'
import { Text } from '@/components/ui/Text'
import { colors } from '@/theme/colors'

type NotificationTab = 'all' | 'mentions' | 'updates'
type NotificationDay = 'today' | 'yesterday'

type SocialVariant = 'reply' | 'repost' | 'like' | 'mention'
type UpdateVariant =
  | 'session'
  | 'course-complete'
  | 'anon-live'
  | 'anon-rejected'
  | 'streak'
  | 'subscription'
  | 'drop'
  | 'tester'
type NotificationVariant = SocialVariant | UpdateVariant | 'follow'

interface NotificationItem {
  id: string
  variant: NotificationVariant
  day: NotificationDay
  timeAgo: string
  unread: boolean
  actorName?: string
  actorAvatarSeed?: string
  title: string
  body?: string
  promoImage?: boolean
}

const SOCIAL_VARIANTS: NotificationVariant[] = [
  'reply',
  'repost',
  'like',
  'mention',
]

const SOCIAL_BADGE: Record<
  SocialVariant,
  { icon: SymbolViewProps['name']; bg: string }
> = {
  reply: { icon: 'bubble.left.fill', bg: colors.light.primary[500] },
  repost: { icon: 'arrow.2.squarepath', bg: colors.light.primary[500] },
  like: { icon: 'heart.fill', bg: colors.light.semantic.error },
  mention: { icon: 'at', bg: colors.light.primary[500] },
}

const UPDATE_ICON: Record<
  UpdateVariant,
  {
    emoji?: string
    symbol?: SymbolViewProps['name']
    bg: string
    tint?: string
  }
> = {
  session: {
    symbol: 'graduationcap.fill',
    bg: colors.light.primary[100],
    tint: colors.light.primary[600],
  },
  'course-complete': {
    symbol: 'graduationcap.fill',
    bg: colors.light.primary[100],
    tint: colors.light.primary[600],
  },
  'anon-live': {
    symbol: 'shield.fill',
    bg: colors.light.semantic.error,
    tint: colors.light.neutral.white,
  },
  'anon-rejected': {
    symbol: 'shield.fill',
    bg: colors.light.semantic.error,
    tint: colors.light.neutral.white,
  },
  streak: { emoji: '🔥', bg: colors.light.semantic.warningBg },
  subscription: { emoji: '👑', bg: colors.light.primary[100] },
  drop: {
    symbol: 'bag.fill',
    bg: colors.light.primary[100],
    tint: colors.light.primary[600],
  },
  tester: {
    symbol: 'testtube.2',
    bg: colors.light.primary[100],
    tint: colors.light.primary[600],
  },
}

function initials(name: string) {
  return name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

// No API endpoint yet for notifications.
const TODAY: NotificationItem[] = []
const YESTERDAY: NotificationItem[] = []
const MENTIONS: NotificationItem[] = []

const ALL_NOTIFICATIONS: NotificationItem[] = [...TODAY, ...YESTERDAY]

function renderBody(body: string) {
  const parts = body.split(/(@\w+)/g)
  return parts.map((part, i) =>
    part.startsWith('@') ? (
      <Text key={i} style={styles.bodyMention}>
        {part}
      </Text>
    ) : (
      part
    ),
  )
}

function NotificationLeading({ item }: { item: NotificationItem }) {
  const theme = useTheme()
  if (item.variant === 'follow') {
    return (
      <View style={styles.followAvatars}>
        <View style={[styles.followAvatarWrap, { borderColor: theme.bg }]}>
          <Avatar initials="JE" size="sm" />
        </View>
        <View
          style={[
            [styles.followAvatarWrap, { borderColor: theme.bg }],
            styles.followAvatarOverlap,
          ]}
        >
          <Avatar initials="AB" size="sm" />
        </View>
      </View>
    )
  }

  if (SOCIAL_VARIANTS.includes(item.variant)) {
    const badge = SOCIAL_BADGE[item.variant as SocialVariant]
    return (
      <View style={styles.avatarWrap}>
        <Avatar
          initials={item.actorName ? initials(item.actorName) : '?'}
          size="md"
        />
        <View
          style={[
            [styles.socialBadge, { borderColor: theme.bg }],
            { backgroundColor: badge.bg },
          ]}
        >
          <Icon
            name={badge.icon}
            size={9}
            tintColor={colors.light.neutral.white}
          />
        </View>
      </View>
    )
  }

  const cfg = UPDATE_ICON[item.variant as UpdateVariant]
  return (
    <View style={[styles.iconCircle, { backgroundColor: cfg.bg }]}>
      {cfg.emoji ? (
        <Text style={styles.iconEmoji}>{cfg.emoji}</Text>
      ) : (
        <Icon name={cfg.symbol!} size={18} tintColor={cfg.tint} />
      )}
    </View>
  )
}

function NotificationRow({ item }: { item: NotificationItem }) {
  const theme = useTheme()
  return (
    <View style={[styles.row, item.unread && styles.rowUnread]}>
      <NotificationLeading item={item} />
      <View style={styles.rowContent}>
        <View style={styles.rowTopLine}>
          <Text style={[styles.rowTitle, { color: theme.textAlt }]}>
            {item.actorName && (
              <Text style={[styles.rowActor, { color: theme.text }]}>
                {item.actorName}{' '}
              </Text>
            )}
            {item.title}
          </Text>
          <Text style={[styles.rowTime, { color: theme.textSoft }]}>
            {item.timeAgo}
          </Text>
        </View>

        {item.body && (
          <Text
            style={[styles.rowBody, { color: theme.textMuted }]}
            numberOfLines={2}
          >
            {renderBody(item.body)}
          </Text>
        )}

        {item.variant === 'follow' && (
          <Button
            title="Follow Back"
            size="sm"
            style={styles.followBackButton}
            onPress={() => comingSoon('Following members')}
          />
        )}
      </View>
    </View>
  )
}

function NotificationGroup({
  label,
  items,
}: {
  label: string
  items: NotificationItem[]
}) {
  if (items.length === 0) return null
  return (
    <View>
      <Text variant="label" style={styles.groupLabel}>
        {label}
      </Text>
      {items.map((item) => (
        <NotificationRow key={item.id} item={item} />
      ))}
    </View>
  )
}

export default function NotificationsScreen() {
  const theme = useTheme()
  const [notifications, setNotifications] = useState(ALL_NOTIFICATIONS)
  const [mentions, setMentions] = useState(MENTIONS)
  const [tab, setTab] = useState<NotificationTab>('all')

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
    setMentions((prev) => prev.map((n) => ({ ...n, unread: false })))
  }

  // Grouped once per change to the list, not on every render.
  const { today, yesterday, updatesToday, updatesYesterday } = useMemo(() => {
    const todayItems = notifications.filter((n) => n.day === 'today')
    const yesterdayItems = notifications.filter((n) => n.day === 'yesterday')
    const isUpdate = (n: (typeof notifications)[number]) =>
      !SOCIAL_VARIANTS.includes(n.variant) && n.variant !== 'follow'
    return {
      today: todayItems,
      yesterday: yesterdayItems,
      updatesToday: todayItems.filter(isUpdate),
      updatesYesterday: yesterdayItems.filter(isUpdate),
    }
  }, [notifications])

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: theme.bg },
        { backgroundColor: theme.bg },
      ]}
      edges={['top']}
    >
      <View style={styles.header}>
        <Pressable
          style={[
            styles.backButton,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
          onPress={() => router.back()}
        >
          <Icon name="chevron.left" size={18} tintColor={theme.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.text }]}>
          Notification
        </Text>
        <Pressable onPress={markAllRead} hitSlop={8}>
          <Text style={styles.markAllText}>Mark all as read</Text>
        </Pressable>
      </View>

      <Tabs
        tabs={[
          { value: 'all', label: 'All' },
          { value: 'mentions', label: 'Mentions' },
          { value: 'updates', label: 'Updates' },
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
        {tab === 'all' && (
          <>
            <NotificationGroup label="Today" items={today} />
            <NotificationGroup label="Yesterday" items={yesterday} />
          </>
        )}
        {tab === 'mentions' && (
          <NotificationGroup label="Today" items={mentions} />
        )}
        {tab === 'updates' && (
          <>
            <NotificationGroup label="Today" items={updatesToday} />
            <NotificationGroup label="Yesterday" items={updatesYesterday} />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  markAllText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.light.primary[500],
  },
  tabsRow: {
    paddingHorizontal: 20,
  },
  content: {
    paddingBottom: 120,
  },
  groupLabel: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  rowUnread: {
    backgroundColor: colors.light.primary[50],
  },
  avatarWrap: {
    position: 'relative',
  },
  socialBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  followAvatars: {
    flexDirection: 'row',
    width: 44,
  },
  followAvatarWrap: {
    borderRadius: 999,
    borderWidth: 2,
  },
  followAvatarOverlap: {
    marginLeft: -14,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconEmoji: {
    fontSize: 18,
  },
  rowContent: {
    flex: 1,
  },
  rowTopLine: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  rowTitle: {
    flex: 1,
    fontSize: 14,
    lineHeight: 19,
  },
  rowActor: {
    fontWeight: '700',
  },
  rowTime: {
    fontSize: 12,
  },
  rowBody: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 4,
  },
  bodyMention: {
    color: colors.light.primary[500],
    fontWeight: '600',
  },
  followBackButton: {
    alignSelf: 'flex-start',
    marginTop: 8,
    backgroundColor: colors.light.primary[500],
    borderRadius: 999,
  },
  promoCard: {
    height: 90,
    borderRadius: 16,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    padding: 12,
    marginTop: 10,
  },
  promoText: {
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 19,
  },
})
