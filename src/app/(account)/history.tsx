import { BackButton } from '@/components/ui/BackButton'
import { SwipeTabs } from '@/components/ui/SwipeTabs'
import { useTheme } from '@/hooks/use-theme'
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { router } from 'expo-router'
import { Icon } from '@/components/ui/Icon'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Text } from '@/components/ui/Text'
import { EmptyState } from '@/components/ui/EmptyState'
import { LoadingState } from '@/components/ui/ContentState'
import { PostCard } from '@/components/community'
import type { Post } from '@/types/community'
import { useLikedPosts, useSavedPosts } from '@/api/hooks/posts.hooks'
import { useEngagementStore } from '@/store/useEngagementStore'
import { toLegacyPost } from '@/components/community/postAdapters'

type HistoryTab = 'bookmark' | 'videos' | 'likes'

// Video history has no endpoint yet, so its tab stays empty.
const EMPTY_TABS: Record<'videos', Post[]> = {
  videos: [],
}

const EMPTY_COPY: Record<HistoryTab, { title: string; description: string }> = {
  bookmark: {
    title: 'No bookmarks yet',
    description: 'Posts you bookmark will show up here.',
  },
  videos: {
    title: 'No saved videos yet',
    description: 'Videos you bookmark will show up here.',
  },
  likes: {
    title: 'No likes yet',
    description: 'Posts you like will show up here.',
  },
}

export default function HistoryScreen() {
  const theme = useTheme()
  const [tab, setTab] = useState<HistoryTab>('bookmark')
  const savedQuery = useSavedPosts()
  const likedQuery = useLikedPosts()
  const overrides = useEngagementStore((st) => st.overrides)
  // Posts the user has just un-saved or un-liked leave the list at once.
  const savedPosts = (savedQuery.data?.items ?? [])
    .filter((post) => overrides[post.id]?.saved !== false)
    .map((post) => toLegacyPost(post))
  const likedPosts = (likedQuery.data?.items ?? [])
    .filter((post) => overrides[post.id]?.liked !== false)
    .map((post) => toLegacyPost(post))
  const tabData: Record<HistoryTab, Post[]> = {
    bookmark: savedPosts,
    likes: likedPosts,
    ...EMPTY_TABS,
  }
  const queryFor = (page: HistoryTab) =>
    page === 'bookmark' ? savedQuery : page === 'likes' ? likedQuery : null

  const handlePostPress = (post: Post) => {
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
        <BackButton />
        <Text variant="h3" style={styles.title}>
          History
        </Text>
        <Pressable
          style={[
            styles.searchButton,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
          onPress={() => router.push('/(community)/search')}
        >
          <Icon name="magnifyingglass" size={18} tintColor={theme.text} />
        </Pressable>
      </View>

      <SwipeTabs
        tabs={[
          { value: 'bookmark', label: 'Bookmark', icon: 'bookmark' },
          { value: 'videos', label: 'Videos', icon: 'play.circle' },
          { value: 'likes', label: 'Likes', icon: 'heart' },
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
            {queryFor(page)?.isPending ? (
              <LoadingState variant="card" count={2} />
            ) : queryFor(page)?.isError ? (
              <EmptyState
                title={`Could not load ${page === 'likes' ? 'likes' : 'bookmarks'}`}
                description="Try again later."
              />
            ) : tabData[page].length === 0 ? (
              <EmptyState
                title={EMPTY_COPY[page].title}
                description={EMPTY_COPY[page].description}
              />
            ) : (
              tabData[page].map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  onPress={() => handlePostPress(post)}
                />
              ))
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
  searchButton: {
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
})
