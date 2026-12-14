import { useEngagementStore } from '@/store/useEngagementStore'
import { SwipeTabs } from '@/components/ui/SwipeTabs'
import { useTheme } from '@/hooks/use-theme'
import { toggleLike as toggleLikeQueued } from '@/lib/engagementQueue'
import { EmptyState, LoadingState } from '@/components/ui'
import { FlashList } from '@shopify/flash-list'
import { Avatar } from '@/components/ui/Avatar'
import { initialsOf } from '@/lib/initials'
import { useAuthStore } from '@/store/useAuthStore'
import { Icon } from '@/components/ui/Icon'
import { router } from 'expo-router'
import { useMemo, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { ApiError } from '@/api/client'
import {
  useDeletePostMutation,
  useFeed,
  useMyPosts,
  useRepostMutation,
} from '@/api/hooks/posts.hooks'
import type { PostModerationStatus as ApiPostModerationStatus } from '@/api/services/posts.service'
import { PostCard, RejectionSheet } from '@/components/community'
import { toLegacyPost } from '@/components/community/postAdapters'
import { FilterChips, type FilterChip } from '@/components/ui'
import { Text } from '@/components/ui/Text'
import { useUIStore } from '@/store/useUIStore'
import { colors } from '@/theme/colors'
import { shadows } from '@/theme/shadows'
import type { Post, PostModerationStatus } from '@/types/community'
import { usePullToRefresh } from '@/hooks/usePullToRefresh'

type FeedTab = 'forYou' | 'myPosts'
type StatusFilter = 'all' | PostModerationStatus

const noop = () => {}

const STATUS_CHIPS: FilterChip<StatusFilter>[] = [
  { value: 'all', label: 'All Posts' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
]

const STATUS_TO_API: Record<PostModerationStatus, ApiPostModerationStatus> = {
  pending: 'PENDING',
  approved: 'PUBLISHED',
  rejected: 'REJECTED',
}

export default function FeedScreen() {
  const theme = useTheme()
  const { refreshControl } = usePullToRefresh()
  const showToast = useUIStore((s) => s.showToast)
  const openDrawer = useUIStore((s) => s.openDrawer)
  const authUser = useAuthStore((s) => s.user)
  const [tab, setTab] = useState<FeedTab>('forYou')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const likedIds = useEngagementStore((s) => s.likedIds)
  const [rejectedPost, setRejectedPost] = useState<Post | null>(null)

  const {
    data: feedPage,
    isPending: feedPending,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useFeed({ sort: 'NEW' })
  const { data: myApiPosts = [], isPending: myPending } = useMyPosts(
    statusFilter === 'all' ? undefined : STATUS_TO_API[statusFilter],
  )
  const { mutateAsync: repost } = useRepostMutation()
  const { mutateAsync: deletePost } = useDeletePostMutation()

  const forYouPosts = useMemo(
    () => (feedPage?.items ?? []).map((post) => toLegacyPost(post, likedIds)),
    [feedPage, likedIds],
  )
  const visibleMyPosts = useMemo(
    () => myApiPosts.map((post) => toLegacyPost(post, likedIds)),
    [myApiPosts, likedIds],
  )

  const toggleLike = (post: Post) => toggleLikeQueued(post.id)

  const handleRepost = async (post: Post) => {
    try {
      await repost({ id: post.id })
      showToast('Reposted.', 'success')
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Could not repost. Please try again.'
      showToast(message, 'error')
    }
  }

  const handlePostPress = (post: Post) => {
    if (post.moderationStatus === 'rejected') {
      setRejectedPost(post)
      return
    }
    router.push(`/(community)/thread/${post.id}`)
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
      <View style={styles.headerRow}>
        <Pressable
          onPress={openDrawer}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Open menu"
        >
          <Avatar
            uri={authUser?.avatarUrl}
            initials={initialsOf(authUser?.displayName?.split(' ')[0] ?? '')}
            size="sm"
          />
        </Pressable>
        <Text style={styles.streakEmoji}>🔥</Text>
        <Pressable
          style={[
            styles.bellButton,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Notifications"
          onPress={() => router.push('/(tabs)/home/notifications')}
        >
          <Icon name="bell" size={18} tintColor={theme.text} />
        </Pressable>
      </View>

      <SwipeTabs
        tabs={[
          { value: 'forYou', label: 'For ou' },
          { value: 'myPosts', label: 'My posts' },
        ]}
        value={tab}
        onChange={setTab}
        style={styles.tabsRow}
      >
        {(page) => (
          <FlashList
            refreshControl={refreshControl}
            data={page === 'forYou' ? forYouPosts : visibleMyPosts}
            extraData={likedIds}
            keyExtractor={(post) => post.id}
            renderItem={({ item: post }) => (
              <PostCard
                post={post}
                showStatus={page === 'myPosts'}
                onPress={() => handlePostPress(post)}
                onLike={() => toggleLike(post)}
                onReply={() => handlePostPress(post)}
                onRepost={() => handleRepost(post)}
                onBookmark={noop}
                onShare={noop}
              />
            )}
            ListHeaderComponent={
              page === 'myPosts' ? (
                <FilterChips
                  chips={STATUS_CHIPS}
                  value={statusFilter}
                  onChange={setStatusFilter}
                />
              ) : null
            }
            ListEmptyComponent={
              (page === 'forYou' ? feedPending : myPending) ? (
                <LoadingState variant="card" count={3} />
              ) : (
                <EmptyState
                  title={
                    page === 'forYou' ? 'No posts yet' : 'You have no posts yet'
                  }
                  description={
                    page === 'forYou'
                      ? 'Be the first to share something with the community.'
                      : 'Posts you create will show up here.'
                  }
                />
              )
            }
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            onEndReached={() => {
              if (page === 'forYou' && hasNextPage && !isFetchingNextPage)
                fetchNextPage()
            }}
            onEndReachedThreshold={0.6}
          />
        )}
      </SwipeTabs>

      <Pressable style={styles.fab} onPress={() => router.push('/create-post')}>
        <Icon
          name="plus"
          size={22}
          tintColor={colors.light.neutral.white}
          weight="bold"
        />
      </Pressable>

      <RejectionSheet
        visible={!!rejectedPost}
        onClose={() => setRejectedPost(null)}
        reason={rejectedPost?.rejectionReason ?? ''}
        onDelete={async () => {
          if (rejectedPost) {
            try {
              await deletePost(rejectedPost.id)
            } catch (err) {
              const message =
                err instanceof ApiError
                  ? err.message
                  : 'Could not delete this post.'
              showToast(message, 'error')
            }
          }
          setRejectedPost(null)
        }}
        onEdit={() => {
          setRejectedPost(null)
          router.push('/create-post')
        }}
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
  streakEmoji: {
    fontSize: 22,
  },
  bellButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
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
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.light.primary[500],
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.lg,
  },
})
