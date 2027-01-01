import { PageEnter } from '@/components/ui/PageEnter'
import { useUnreadCount } from '@/api/hooks/notifications.hooks'
import { useCheckInMutation, useMyStreak } from '@/api/hooks/streaks.hooks'
import {
  DailyIntentionSheet,
  INTENTIONS,
} from '@/components/home/DailyIntentionSheet'
import { DangHub } from '@/components/home/DangHub'
import { PushTokenDebug } from '@/components/home/PushTokenDebug'
import {
  ProfileSetupSheet,
  profileSetupItems,
} from '@/components/home/ProfileSetupSheet'
import { EmptyState, LoadingState } from '@/components/ui'
import { Icon } from '@/components/ui/Icon'
import { SwipeTabs } from '@/components/ui/SwipeTabs'
import { useTheme } from '@/hooks/use-theme'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { FlashList } from '@shopify/flash-list'
import { router } from 'expo-router'
import { useEffect, useMemo, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'

import { useFeed } from '@/api/hooks/posts.hooks'
import { useFollowing, useMemberProfilesByIds } from '@/api/hooks/users.hooks'
import { PostCard } from '@/components/community'
import { toLegacyPost } from '@/components/community/postAdapters'
import { StreakModal } from '@/components/home'
import { Avatar } from '@/components/ui/Avatar'
import { Text } from '@/components/ui/Text'
import { usePullToRefresh } from '@/hooks/usePullToRefresh'
import { initialsOf } from '@/lib/initials'
import { useAuthStore } from '@/store/useAuthStore'
import { useUIStore } from '@/store/useUIStore'
import { colors } from '@/theme/colors'
import { shadows } from '@/theme/shadows'
import type { Post } from '@/types/community'

type HomeTab = 'hub' | 'forYou' | 'following'
const TAB_ITEMS = [
  { value: 'hub' as const, label: 'Dang Hub' },
  { value: 'forYou' as const, label: 'For you' },
  { value: 'following' as const, label: 'Following' },
]

const INTENTION_KEY = 'dang.dailyIntention'

function todayKey(): string {
  return new Date().toISOString().slice(0, 10)
}

function greeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

export default function HomeScreen() {
  const theme = useTheme()
  const { refreshControl } = usePullToRefresh()
  const user = useAuthStore((s) => s.user)
  const firstName = user?.displayName?.split(' ')[0] ?? ''
  const openDrawer = useUIStore((s) => s.openDrawer)
  const [tab, setTab] = useState<HomeTab>('hub')
  const [streakVisible, setStreakVisible] = useState(false)
  const [intentionVisible, setIntentionVisible] = useState(false)
  const [profileDismissed, setProfileDismissed] = useState(false)
  const { data: streak } = useMyStreak()
  const { data: unread } = useUnreadCount()
  const unreadCount = unread?.count ?? 0
  const profileIncomplete = profileSetupItems(user).some((item) => !item.done)
  // The checklist waits until the daily intention is answered, and can be dismissed for this visit.
  const profileSheetVisible =
    profileIncomplete && !profileDismissed && !intentionVisible
  // Show the daily intention once per day, and the profile checklist until it is complete.
  useEffect(() => {
    let active = true
    AsyncStorage.getItem(INTENTION_KEY).then((raw) => {
      if (!active) return
      const saved = raw ? (JSON.parse(raw) as { date: string }) : null
      if (saved?.date !== todayKey()) setIntentionVisible(true)
    })
    return () => {
      active = false
    }
  }, [])

  const checkIn = useCheckInMutation()
  const saveIntention = (choices: string[]) => {
    setIntentionVisible(false)
    void AsyncStorage.setItem(
      INTENTION_KEY,
      JSON.stringify({ date: todayKey(), choices }),
    )
    // "Not today" sends nothing. Otherwise the picks go to the API as text (max 140 characters).
    const titles = choices
      .map((key) => INTENTIONS.find((i) => i.key === key)?.title)
      .filter((t): t is string => !!t)
    if (titles.length > 0) {
      checkIn.mutate({ intention: titles.join(', ').slice(0, 140) })
    }
  }
  const insets = useSafeAreaInsets()

  const {
    data: feedPage,
    isLoading: feedLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useFeed({ sort: 'NEW' })
  const { data: following = [] } = useFollowing(user?.id ?? '')
  const authorIds = useMemo(
    () =>
      (feedPage?.items ?? [])
        .filter((post) => !post.isAnonymous && post.authorId)
        .map((post) => post.authorId!),
    [feedPage],
  )
  const authors = useMemberProfilesByIds(authorIds)

  // Anonymous posts never get author details, so their identity stays hidden.
  const forYouPosts = useMemo(
    () =>
      (feedPage?.items ?? []).map((post) => {
        const legacy = toLegacyPost(post)
        // The feed response carries the author; the profile lookup only fills gaps.
        if (legacy.author || post.isAnonymous || !post.authorId) return legacy
        const author = authors.get(post.authorId)
        return author
          ? {
              ...legacy,
              author: {
                id: author.id,
                displayName: author.displayName,
                handle: author.handle,
                avatarUrl: author.avatarUrl,
              },
            }
          : legacy
      }),
    [feedPage, authors],
  )
  const followingPosts = useMemo(() => {
    const followingIds = new Set(following.map((member) => member.id))
    return forYouPosts.filter(
      (post) => !!post.authorId && followingIds.has(post.authorId),
    )
  }, [forYouPosts, following])

  const handlePostPress = (post: Post) => {
    router.push(`/(community)/thread/${post.id}`)
  }

  const renderFeed = (kind: 'forYou' | 'following') => {
    const data = kind === 'forYou' ? forYouPosts : followingPosts
    return (
      <FlashList
        refreshControl={refreshControl}
        data={data}
        keyExtractor={(post) => post.id}
        renderItem={({ item: post }) => (
          <PostCard post={post} onPress={() => handlePostPress(post)} />
        )}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        onEndReached={() => {
          if (hasNextPage && !isFetchingNextPage) fetchNextPage()
        }}
        onEndReachedThreshold={0.6}
        ListFooterComponent={
          isFetchingNextPage ? (
            <Text style={[styles.emptyText, { color: theme.textMuted }]}>
              Loading more…
            </Text>
          ) : null
        }
        ListEmptyComponent={
          feedLoading ? (
            <LoadingState variant="card" count={3} />
          ) : (
            <EmptyState
              title={
                kind === 'forYou'
                  ? 'No posts yet'
                  : 'Nothing from people you follow'
              }
              description={
                kind === 'forYou'
                  ? 'Be the first to share something with the community.'
                  : 'Follow members to see their posts here.'
              }
            />
          )
        }
      />
    )
  }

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
        <PushTokenDebug />
        <View style={styles.headerRow}>
          <Pressable onPress={openDrawer} hitSlop={8}>
            <Avatar
              uri={user?.avatarUrl}
              initials={initialsOf(firstName)}
              size="sm"
            />
          </Pressable>
          <View style={styles.greetingBlock}>
            <Text
              style={[styles.greetingText, { color: theme.text }]}
              numberOfLines={1}
            >
              {greeting()}, {firstName || 'there'}
            </Text>
            <Text style={[styles.dateText, { color: theme.textMuted }]}>
              {new Date().toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
              })}
            </Text>
          </View>
          <Pressable
            style={[
              styles.streakPill,
              { backgroundColor: theme.surface },
              { backgroundColor: theme.surface },
            ]}
            onPress={() => setStreakVisible(true)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Streak"
          >
            <Text style={[styles.streakText, { color: theme.text }]}>
              {streak?.current ?? 0} 🔥
            </Text>
          </Pressable>
          <Pressable
            style={[
              styles.bellButton,
              { backgroundColor: theme.surface },
              { backgroundColor: theme.surface },
            ]}
            onPress={() => router.push('/home/notifications')}
            accessibilityRole="button"
            accessibilityLabel={
              unreadCount > 0
                ? `Notifications, ${unreadCount} unread`
                : 'Notifications'
            }
          >
            <Icon name="bell" size={18} tintColor={theme.text} />
            {unreadCount > 0 && (
              <View style={[styles.bellBadge, { borderColor: theme.bg }]}>
                <Text style={styles.bellBadgeText}>
                  {unreadCount > 99 ? '99+' : unreadCount}
                </Text>
              </View>
            )}
          </Pressable>
        </View>

        <SwipeTabs
          tabs={TAB_ITEMS}
          value={tab}
          onChange={setTab}
          style={styles.tabsRow}
        >
          {(page) => (page === 'hub' ? <DangHub /> : renderFeed(page))}
        </SwipeTabs>

        <Pressable
          style={[styles.fab, { bottom: insets.bottom + 96 }]}
          onPress={() => router.push('/(community)/create-post')}
        >
          <Icon
            name="plus"
            size={22}
            tintColor={colors.light.neutral.white}
            weight="bold"
          />
        </Pressable>

        <StreakModal
          streakCount={streak?.current}
          visible={streakVisible}
          onClose={() => setStreakVisible(false)}
        />

        {/* Renders nothing while hidden; see DailyIntentionSheet. */}
        <DailyIntentionSheet
          visible={intentionVisible}
          onDone={saveIntention}
        />

        <ProfileSetupSheet
          visible={profileSheetVisible}
          user={user}
          onClose={() => setProfileDismissed(true)}
        />
      </SafeAreaView>
    </PageEnter>
  )
}

const styles = StyleSheet.create({
  emptyText: {
    textAlign: 'center',
    marginTop: 32,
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
  greetingBlock: {
    flex: 1,
    marginHorizontal: 12,
  },
  greetingText: {
    fontSize: 16,
    fontWeight: '600',
  },
  dateText: {
    fontSize: 12,
  },
  streakPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    marginRight: 8,
  },
  streakText: {
    fontSize: 14,
    fontWeight: '600',
  },
  bellButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellBadge: {
    position: 'absolute',
    top: 2,
    right: 0,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    borderWidth: 2,
    backgroundColor: colors.light.semantic.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellBadgeText: {
    color: colors.light.neutral.white,
    fontSize: 10,
    fontWeight: '700',
  },
  tabsRow: {
    paddingHorizontal: 20,
    marginTop: 16,
  },
  content: {
    paddingHorizontal: 12,
    paddingTop: 16,
    paddingBottom: 100,
    gap: 4,
  },
  fab: {
    position: 'absolute',
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.light.primary[500],
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.lg,
  },
})
