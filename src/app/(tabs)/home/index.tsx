import { EmptyState, LoadingState, Tabs } from '@/components/ui'
import { Icon } from '@/components/ui/Icon'
import { FlashList } from '@shopify/flash-list'
import { router } from 'expo-router'
import { useMemo, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'

import { useFeed } from '@/api/hooks/posts.hooks'
import { useFollowing, useMemberProfilesByIds } from '@/api/hooks/users.hooks'
import { PostCard } from '@/components/community'
import { toLegacyPost } from '@/components/community/postAdapters'
import { StreakModal } from '@/components/home'
import { Avatar } from '@/components/ui/Avatar'
import { Text } from '@/components/ui/Text'
import { initialsOf } from '@/lib/initials'
import { useAuthStore } from '@/store/useAuthStore'
import { useUIStore } from '@/store/useUIStore'
import { colors } from '@/theme/colors'
import { shadows } from '@/theme/shadows'
import type { Post } from '@/types/community'

type HomeTab = 'forYou' | 'following'

export default function HomeScreen() {
  const user = useAuthStore((s) => s.user)
  const firstName = user?.displayName?.split(' ')[0] ?? ''
  const openDrawer = useUIStore((s) => s.openDrawer)
  const [tab, setTab] = useState<HomeTab>('forYou')
  const [streakVisible, setStreakVisible] = useState(false)
  const insets = useSafeAreaInsets()

  const {
    data: feedPage,
    isLoading: feedLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useFeed({ sort: 'NEW' })
  const { data: following = [] } = useFollowing(user?.id ?? '')
  console.log({ following })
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
        const author =
          !post.isAnonymous && post.authorId
            ? authors.get(post.authorId)
            : undefined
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

  const posts = tab === 'forYou' ? forYouPosts : followingPosts

  const handlePostPress = (post: Post) => {
    router.push(`/(community)/thread/${post.id}`)
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.headerRow}>
        <Pressable onPress={openDrawer} hitSlop={8}>
          <Avatar
            uri={user?.avatarUrl}
            initials={initialsOf(firstName)}
            size="sm"
          />
        </Pressable>
        <Pressable onPress={() => setStreakVisible(true)} hitSlop={8}>
          <Text style={styles.streakEmoji}>🔥</Text>
        </Pressable>
        <Pressable
          style={styles.bellButton}
          onPress={() => router.push('/home/notifications')}
        >
          <Icon name="bell" size={18} tintColor={colors.light.text} />
        </Pressable>
      </View>

      <Tabs
        tabs={[
          { value: 'forYou', label: 'For you' },
          { value: 'following', label: 'Following' },
        ]}
        value={tab}
        onChange={setTab}
        style={styles.tabsRow}
      />

      <FlashList
        data={posts}
        keyExtractor={(post) => post.id}
        renderItem={({ item: post }) => (
          <PostCard
            post={post}
            onPress={() => handlePostPress(post)}
            onLike={() => {}}
            onReply={() => {}}
            onRepost={() => {}}
            onBookmark={() => {}}
            onShare={() => {}}
          />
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
            <Text style={styles.emptyText}>Loading more…</Text>
          ) : null
        }
        ListEmptyComponent={
          feedLoading ? (
            <LoadingState variant="card" count={3} />
          ) : (
            <EmptyState
              title={
                tab === 'forYou'
                  ? 'No posts yet'
                  : 'Nothing from people you follow'
              }
              description={
                tab === 'forYou'
                  ? 'Be the first to share something with the community.'
                  : 'Follow members to see their posts here.'
              }
            />
          )
        }
      />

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
        visible={streakVisible}
        onClose={() => setStreakVisible(false)}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  emptyText: {
    textAlign: 'center',
    color: colors.light.textMuted,
    marginTop: 32,
  },
  safeArea: {
    flex: 1,
    backgroundColor: colors.light.bg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  streakEmoji: {
    fontSize: 22,
  },
  bellButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.light.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsRow: {
    paddingHorizontal: 20,
    marginTop: 16,
  },
  content: {
    paddingHorizontal: 20,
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
