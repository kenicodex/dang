import { Icon } from '@/components/ui/Icon'
import { useTheme } from '@/hooks/use-theme'
import { router } from 'expo-router'
import type { SymbolViewProps } from 'expo-symbols'
import { useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from '@/api/hooks/notifications.hooks'
import { useFollowMemberMutation } from '@/api/hooks/users.hooks'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { SwipeTabs } from '@/components/ui/SwipeTabs'
import { Text } from '@/components/ui/Text'
import { colors } from '@/theme/colors'
import type {
  NotificationItem as ApiNotification,
  NotificationType,
} from '@/types/notifications'

type NotificationTab = 'all' | 'mentions' | 'updates'
type NotificationDay = 'today' | 'yesterday' | 'earlier'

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
  actorAvatarUrl?: string
  title: string
  body?: string
  promoImage?: boolean
  /** The API notification, kept so a tap can find the screen it refers to. */
  raw: ApiNotification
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

const SOCIAL_TYPES: NotificationType[] = [
  'LIKE',
  'REPLY',
  'REPOST',
  'MENTION',
  'FOLLOW',
]

// Maps each API notification type to the row style used on this screen.
// Types not listed here show as a generic update.
const TYPE_VARIANT: Partial<Record<NotificationType, NotificationVariant>> = {
  LIKE: 'like',
  REPLY: 'reply',
  REPOST: 'repost',
  MENTION: 'mention',
  FOLLOW: 'follow',
  LEARNING: 'course-complete',
  EVENT: 'session',
  EVENT_REMINDER: 'session',
  PAYMENT: 'subscription',
  REWARD: 'streak',
  PERK: 'drop',
  MODERATION: 'anon-rejected',
}

function dayOf(iso?: string): NotificationDay {
  if (!iso) return 'earlier'
  const t = Date.parse(iso)
  if (Number.isNaN(t)) return 'earlier'
  const now = new Date()
  const startToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime()
  if (t >= startToday) return 'today'
  if (t >= startToday - 86_400_000) return 'yesterday'
  return 'earlier'
}

function timeAgo(iso?: string): string {
  if (!iso) return ''
  const t = Date.parse(iso)
  if (Number.isNaN(t)) return ''
  const minutes = Math.floor((Date.now() - t) / 60_000)
  if (minutes < 1) return 'now'
  if (minutes < 60) return `${minutes}m`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h`
  return `${Math.floor(hours / 24)}d`
}

const VARIANTS = new Set<string>([
  'reply',
  'repost',
  'like',
  'mention',
  'follow',
  'session',
  'course-complete',
  'anon-live',
  'anon-rejected',
  'streak',
  'subscription',
  'drop',
  'tester',
])

// Titles such as "j_nathan reposted your post" carry the actor's name.
const ACTOR_TITLE =
  /^(\S+) (reposted|liked|replied|mentioned|followed|commented)\b\s*/

/** First non-empty string among the given fields of the API notification. */
function pick(n: object, keys: string[]): string | undefined {
  for (const key of keys) {
    const value = (n as Record<string, unknown>)[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return undefined
}

/**
 * Maps the API's deepLink (for example "/events/<id>?reminder=15m") to a route in this app.
 * The app's folders are route groups, so the API paths are rewritten to include them.
 * Returns null for paths the app has no screen for (for example admin pages).
 */
function routeFromDeepLink(link: string): string | null {
  const [path, query] = link.split('?')
  const suffix = query ? `?${query}` : ''
  const live = /^\/spaces\/([^/]+)\/live\/([^/]+)$/.exec(path)
  if (live) return `/(circles)/${live[1]}/live/${live[2]}${suffix}`
  const match = /^\/(events|users|messages|posts)\/([^/]+)$/.exec(path)
  if (!match) return null
  const [, kind, id] = match
  const route = {
    events: `/(events)/${id}`,
    users: `/(community)/profile/${id}`,
    messages: `/(chat)/thread/${id}`,
    posts: `/(community)/thread/${id}`,
  }[kind as 'events' | 'users' | 'messages' | 'posts']
  return `${route}${suffix}`
}

/**
 * The screen a notification refers to, or null if it can't be found from the data.
 * Checks the deepLink first, then the screen for its kind.
 */
function routeForNotification(n: ApiNotification): string | null {
  const deepLink = pick(n, ['deepLink'])
  if (deepLink) {
    const route = routeFromDeepLink(deepLink)
    if (route) return route
  }

  const postId = pick(n, ['postId', 'targetPostId'])
  const eventId = pick(n, ['eventId', 'targetEventId'])
  const spaceId = pick(n, ['spaceId', 'circleId'])
  const actorId =
    pick(n, ['actorId', 'fromUserId', 'senderId']) ??
    pick(n.actor ?? {}, ['id'])
  const courseId = pick(n, ['courseId'])
  const dropId = pick(n, ['dropId'])
  const entityId = pick(n, ['entityId', 'targetId'])

  switch (n.variant ?? n.type) {
    case 'LIKE':
    case 'REPLY':
    case 'REPOST':
    case 'MENTION':
    case 'like':
    case 'reply':
    case 'repost':
    case 'mention': {
      const id = postId ?? entityId
      return id ? `/(community)/thread/${id}` : null
    }
    case 'FOLLOW':
    case 'follow':
      return actorId ? `/(community)/profile/${actorId}` : null
    case 'EVENT':
    case 'EVENT_REMINDER':
    case 'session':
      return eventId ? `/(events)/${eventId}` : null
    case 'anon-live':
      return spaceId && eventId ? `/(circles)/${spaceId}/live/${eventId}` : null
    case 'anon-rejected':
      return spaceId ? `/(circles)/${spaceId}` : null
    case 'LEARNING':
    case 'course-complete':
      return courseId ? `/(learning)/course/${courseId}` : null
    case 'drop':
      return dropId ? `/(lifestyle)/drop/${dropId}` : null
    case 'PAYMENT':
    case 'subscription':
      return '/(account)/subscription'
    case 'streak':
      return '/(account)/challenges'
    default:
      return null
  }
}

function toRow(n: ApiNotification): NotificationItem {
  const rawTitle = n.title?.trim() || 'New notification'
  let actorName =
    typeof n.actorName === 'string' && n.actorName.trim()
      ? n.actorName.trim()
      : pick(n.actor ?? {}, ['displayName', 'handle'])
  const actorAvatarUrl = pick(n.actor ?? {}, ['avatarUrl'])
  let title = rawTitle
  if (!actorName) {
    const match = ACTOR_TITLE.exec(rawTitle)
    if (match) {
      actorName = match[1]
      title = `${match[2]} ${rawTitle.slice(match[0].length)}`.trim()
    }
  }
  // The name is shown on its own line, so drop it from the title ("X followed you" -> "followed you").
  if (actorName && title.startsWith(actorName)) {
    title = title.slice(actorName.length).trim()
  }
  const variant =
    typeof n.variant === 'string' && VARIANTS.has(n.variant)
      ? (n.variant as NotificationVariant)
      : (n.type && TYPE_VARIANT[n.type]) || 'session'
  return {
    id: n.id,
    raw: n,
    variant,
    day:
      n.day === 'today' || n.day === 'yesterday' || n.day === 'earlier'
        ? n.day
        : dayOf(n.createdAt),
    timeAgo: n.timeAgo ?? timeAgo(n.createdAt),
    unread:
      typeof n.unread === 'boolean'
        ? n.unread
        : n.isRead === false || n.read === false,
    actorName,
    actorAvatarUrl,
    title,
    body: n.body,
  }
}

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
      <View style={styles.followAvatarWrap}>
        <Avatar
          uri={item.actorAvatarUrl}
          initials={item.actorName ? initials(item.actorName) : '?'}
          size="md"
        />
      </View>
    )
  }

  if (SOCIAL_VARIANTS.includes(item.variant)) {
    const badge = SOCIAL_BADGE[item.variant as SocialVariant]
    return (
      <View style={styles.avatarWrap}>
        <Avatar
          uri={item.actorAvatarUrl}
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

function NotificationRow({
  item,
  onPress,
}: {
  item: NotificationItem
  onPress: (item: NotificationItem) => void
}) {
  const theme = useTheme()
  const followBack = useFollowMemberMutation()
  const actorId = pick(item.raw.actor ?? {}, ['id'])
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => onPress(item)}
      style={[styles.row, item.unread && { backgroundColor: theme.brandSoft }]}
    >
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

        {item.variant === 'follow' && actorId && (
          <Button
            title={followBack.isSuccess ? 'Following' : 'Follow Back'}
            size="sm"
            loading={followBack.isPending}
            disabled={followBack.isPending || followBack.isSuccess}
            style={styles.followBackButton}
            onPress={() => followBack.mutate(actorId)}
          />
        )}
      </View>
    </Pressable>
  )
}

function NotificationGroup({
  label,
  items,
  onRowPress,
}: {
  label: string
  items: NotificationItem[]
  onRowPress: (item: NotificationItem) => void
}) {
  if (items.length === 0) return null
  return (
    <View>
      <Text variant="label" style={styles.groupLabel}>
        {label}
      </Text>
      {items.map((item) => (
        <NotificationRow key={item.id} item={item} onPress={onRowPress} />
      ))}
    </View>
  )
}

function DayGroups({
  items,
  onRowPress,
}: {
  items: NotificationItem[]
  onRowPress: (item: NotificationItem) => void
}) {
  const groups = useMemo(
    () => ({
      today: items.filter((n) => n.day === 'today'),
      yesterday: items.filter((n) => n.day === 'yesterday'),
      earlier: items.filter((n) => n.day === 'earlier'),
    }),
    [items],
  )
  return (
    <>
      <NotificationGroup
        label="Today"
        items={groups.today}
        onRowPress={onRowPress}
      />
      <NotificationGroup
        label="Yesterday"
        items={groups.yesterday}
        onRowPress={onRowPress}
      />
      <NotificationGroup
        label="Earlier"
        items={groups.earlier}
        onRowPress={onRowPress}
      />
    </>
  )
}

export default function NotificationsScreen() {
  const theme = useTheme()
  const [tab, setTab] = useState<NotificationTab>('all')
  const notificationsQuery = useNotifications()
  const markRead = useMarkNotificationRead()
  const markAllRead = useMarkAllNotificationsRead()
  const notifications = useMemo(
    () =>
      (notificationsQuery.data?.pages ?? [])
        .flatMap((page) => page.items)
        .map(toRow),
    [notificationsQuery.data],
  )

  const { mentions, updates } = useMemo(
    () => ({
      mentions: notifications.filter((n) => n.variant === 'mention'),
      updates: notifications.filter(
        (n) => !SOCIAL_VARIANTS.includes(n.variant) && n.variant !== 'follow',
      ),
    }),
    [notifications],
  )

  const onRowPress = (item: NotificationItem) => {
    if (item.unread) markRead.mutate(item.id)
    const route = routeForNotification(item.raw)
    if (route) {
      router.push(route as Parameters<typeof router.push>[0])
    }
  }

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
        <Pressable
          onPress={() => markAllRead.mutate()}
          disabled={markAllRead.isPending || notifications.length === 0}
          hitSlop={8}
        >
          <Text style={styles.markAllText}>Mark all as read</Text>
        </Pressable>
      </View>

      <SwipeTabs
        tabs={[
          { value: 'all', label: 'All' },
          { value: 'mentions', label: 'Mentions' },
          { value: 'updates', label: 'Updates' },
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
            {notificationsQuery.isPending ? (
              <View style={styles.loading}>
                <ActivityIndicator color={colors.light.primary[500]} />
                <Text style={[styles.loadingText, { color: theme.textMuted }]}>
                  Loading notifications…
                </Text>
              </View>
            ) : notificationsQuery.isError ? (
              <EmptyState
                compact
                title="Couldn't load notifications"
                description="Check your connection and try again."
                actionLabel="Try again"
                onAction={() => notificationsQuery.refetch()}
              />
            ) : page === 'all' ? (
              notifications.length === 0 ? (
                <EmptyState compact title="No notifications yet" />
              ) : (
                <DayGroups items={notifications} onRowPress={onRowPress} />
              )
            ) : page === 'mentions' ? (
              mentions.length === 0 ? (
                <EmptyState compact title="No mentions yet" />
              ) : (
                <DayGroups items={mentions} onRowPress={onRowPress} />
              )
            ) : updates.length === 0 ? (
              <EmptyState compact title="No updates yet" />
            ) : (
              <DayGroups items={updates} onRowPress={onRowPress} />
            )}

            {notificationsQuery.hasNextPage && (
              <Button
                title="Load more"
                variant="secondary"
                size="sm"
                loading={notificationsQuery.isFetchingNextPage}
                style={styles.loadMore}
                onPress={() => notificationsQuery.fetchNextPage()}
              />
            )}
          </ScrollView>
        )}
      </SwipeTabs>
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
    fontWeight: '500',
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
  loading: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 48,
  },
  loadingText: {
    fontSize: 14,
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
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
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
  loadMore: {
    alignSelf: 'center',
    marginTop: 16,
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
