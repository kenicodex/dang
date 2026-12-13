import { LoadingState } from '@/components/ui/ContentState'
import { useTheme } from '@/hooks/use-theme'
import { FlashList } from '@shopify/flash-list'
import { useRouter } from 'expo-router'
import { StyleSheet, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Icon } from '@/components/ui/Icon'

import { Text } from '@/components/ui/Text'
import { PostCard } from '@/components/community'
import { toLegacyPost } from '@/components/community/postAdapters'
import { usePostSearch } from '@/api/hooks/posts.hooks'
import { useDeferredValue, useMemo, useState } from 'react'
import { EmptyState } from '@/components/ui/EmptyState'
import { usePullToRefresh } from '@/hooks/usePullToRefresh'

export default function SearchScreen() {
  const theme = useTheme()
  const { refreshControl } = usePullToRefresh()
  const router = useRouter()
  const [query, setQuery] = useState('')
  // Deferred so typing stays responsive and the search runs once the input settles.
  const deferredQuery = useDeferredValue(query)
  const { data: results = [], isFetching } = usePostSearch({ q: deferredQuery })
  const posts = useMemo(
    () => results.map((post) => toLegacyPost(post)),
    [results],
  )
  const hasQuery = query.trim().length > 0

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
        <View
          style={[
            styles.searchField,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
        >
          <Icon name="magnifyingglass" size={16} tintColor={theme.textSoft} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search posts"
            placeholderTextColor={theme.textSoft}
            style={[styles.searchInput, { color: theme.text }]}
            autoFocus
          />
        </View>
      </View>

      <FlashList
        refreshControl={refreshControl}
        data={posts}
        keyExtractor={(post) => post.id}
        renderItem={({ item: post }) => (
          <PostCard
            post={post}
            onPress={() => router.push(`/(community)/thread/${post.id}`)}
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
        ListHeaderComponent={
          hasQuery && isFetching && posts.length > 0 ? (
            <LoadingState variant="card" count={3} />
          ) : null
        }
        ListEmptyComponent={
          !hasQuery ? (
            <Text style={[styles.empty, { color: theme.textMuted }]}>
              Search for posts by keyword.
            </Text>
          ) : isFetching ? (
            <LoadingState variant="card" count={3} />
          ) : (
            <EmptyState title="No posts found" />
          )
        }
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  searchField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 32,
    gap: 4,
  },
  empty: {
    textAlign: 'center',
    marginTop: 40,
  },
})
