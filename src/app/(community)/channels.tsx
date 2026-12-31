import { useInfiniteSpaces } from '@/api/hooks/spaces.hooks'
import { fitsOnScreen, isNearEnd } from '@/lib/infiniteScroll'
import { SpaceCard } from '@/components/community/SpaceCard'
import { SpaceGridCard } from '@/components/community/SpaceGridCard'
import { CATEGORIES } from '@/components/community/spaces.data'
import { EmptyState } from '@/components/ui'
import { Avatar } from '@/components/ui/Avatar'
import { Icon } from '@/components/ui/Icon'
import { SpacesListSkeleton } from '@/components/ui/LoadingScreens'
import { SwipeNestedScrollView, SwipeTabs } from '@/components/ui/SwipeTabs'
import { Text } from '@/components/ui/Text'

import { useTheme } from '@/hooks/use-theme'
import { usePullToRefresh } from '@/hooks/usePullToRefresh'
import { useAuthStore, useUIStore } from '@/store'
import { colors } from '@/theme/colors'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useRef, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'

type Tab = 'discover' | 'mine'

export default function SpacesScreen() {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  const { refreshControl } = usePullToRefresh()
  const router = useRouter()
  const user = useAuthStore((s) => s.user)
  const openDrawer = useUIStore((s) => s.openDrawer)

  const { tab: tabParam } = useLocalSearchParams<{ tab?: string }>()
  const [tab, setTab] = useState<Tab>(tabParam === 'mine' ? 'mine' : 'discover')
  const [layout, setLayout] = useState<'list' | 'grid'>('list')
  // The tab stays mounted when it is opened again with a new parameter, so follow the parameter.
  const [seenTabParam, setSeenTabParam] = useState(tabParam)
  if (tabParam !== seenTabParam) {
    setSeenTabParam(tabParam)
    if (tabParam === 'mine') setTab('mine')
  }
  const [category, setCategory] = useState('All')

  const categoryParam = category === 'All' ? undefined : category
  // Each tab asks the server for its own list: discover, or the signed-in user's spaces.
  const discoverQuery = useInfiniteSpaces({
    tab: 'discover',
    category: categoryParam,
  })
  const mineQuery = useInfiniteSpaces({
    tab: 'mine',
    category: categoryParam,
  })
  const discoverPage = discoverQuery.data
  const minePage = mineQuery.data
  const discoverLoading = discoverQuery.isPending
  const mineLoading = mineQuery.isPending
  // Loads the next page of a tab once its list nears the end (or is too short to scroll).
  const listHeight = useRef(0)
  const loadMoreFor = (page: Tab) => {
    const query = page === 'mine' ? mineQuery : discoverQuery
    if (query.hasNextPage && !query.isFetchingNextPage)
      void query.fetchNextPage()
  }
  // The API lists oldest first, so sort newest first here. Each page shows only its own list,
  // so swiping never shows the other tab's spaces.
  const isLoading = tab === 'mine' ? mineLoading : discoverLoading
  const visibleFor = (page: Tab) => {
    const list = (page === 'mine' ? minePage : discoverPage)?.items ?? []
    return [...list].sort(
      (a, b) =>
        (new Date(b.createdAt).getTime() || 0) -
        (new Date(a.createdAt).getTime() || 0),
    )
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
        <Pressable onPress={openDrawer} hitSlop={8}>
          <Avatar
            uri={user?.avatarUrl}
            initials={(user?.displayName ?? 'Me').slice(0, 2).toUpperCase()}
            size="md"
            ring
          />
        </Pressable>
        <Text variant="h3" style={styles.title}>
          Spaces
        </Text>
        <View style={styles.headerActions}>
          <Pressable
            style={[styles.searchButton, { backgroundColor: theme.surface }]}
            onPress={() => setLayout((l) => (l === 'list' ? 'grid' : 'list'))}
            accessibilityRole="button"
            accessibilityLabel={
              layout === 'list' ? 'Show as grid' : 'Show as list'
            }
          >
            <Icon
              name={layout === 'list' ? 'square.grid.2x2' : 'list.bullet'}
              size={16}
              tintColor={theme.text}
            />
          </Pressable>
          <Pressable
            style={[styles.searchButton, { backgroundColor: theme.surface }]}
            onPress={() => router.push('/(community)/search')}
          >
            <Icon name="magnifyingglass" size={16} tintColor={theme.text} />
          </Pressable>
        </View>
      </View>

      <SwipeTabs
        tabs={[
          { value: 'discover', label: 'Discover' },
          { value: 'mine', label: 'My spaces' },
        ]}
        value={tab}
        onChange={setTab}
        indicatorColor={colors.light.secondary[500]}
        style={styles.tabRow}
      >
        {(page) => (
          <>
            {page === 'discover' && (
              <SwipeNestedScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.categoryScroll}
                contentContainerStyle={styles.categoryContent}
              >
                {CATEGORIES.map((c) => {
                  const isSelected = category === c
                  return (
                    <Pressable
                      key={c}
                      onPress={() => setCategory(c)}
                      style={[
                        [
                          styles.categoryPill,
                          { backgroundColor: theme.surfaceAlt },
                        ],
                        isSelected && styles.categoryPillSelected,
                      ]}
                    >
                      <Text
                        style={[
                          [styles.categoryLabel, { color: theme.text }],
                          isSelected && styles.categoryLabelSelected,
                        ]}
                      >
                        {c}
                      </Text>
                    </Pressable>
                  )
                })}
              </SwipeNestedScrollView>
            )}

            <ScrollView
              refreshControl={refreshControl}
              style={styles.listScroll}
              scrollEventThrottle={200}
              onLayout={(e) => {
                listHeight.current = e.nativeEvent.layout.height
              }}
              onContentSizeChange={(_, height) => {
                if (fitsOnScreen(height, listHeight.current)) loadMoreFor(page)
              }}
              onScroll={(e) => {
                if (isNearEnd(e)) loadMoreFor(page)
              }}
              contentContainerStyle={[
                styles.list,
                // Clears the floating app tab bar (about 70pt above its inset) so the last card scrolls clear of it.
                { paddingBottom: insets.bottom + 110 },
              ]}
              showsVerticalScrollIndicator={false}
            >
              {layout === 'grid' ? (
                <View style={styles.grid}>
                  {visibleFor(page).map((space) => (
                    <SpaceGridCard
                      key={space.id}
                      space={space}
                      onPress={() =>
                        router.push(`/(community)/channel/${space.id}`)
                      }
                    />
                  ))}
                </View>
              ) : (
                visibleFor(page).map((space) => (
                  <SpaceCard
                    key={space.id}
                    space={space}
                    newCount={
                      page === 'mine'
                        ? 0 /* use space.unreadCount */
                        : undefined
                    }
                    onPress={() =>
                      router.push(`/(community)/channel/${space.id}`)
                    }
                  />
                ))
              )}
              {isLoading && <SpacesListSkeleton />}
              {!isLoading && visibleFor(page).length === 0 && (
                <EmptyState
                  title={
                    page === 'mine'
                      ? "You haven't joined any spaces yet"
                      : 'No spaces in this category yet'
                  }
                  description={
                    page === 'mine'
                      ? 'Join a space to see its posts and events here.'
                      : 'Try another category.'
                  }
                />
              )}
            </ScrollView>
          </>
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
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 4,
  },
  title: {
    flex: 1,
    textAlign: 'center',
  },
  searchButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabRow: {
    paddingHorizontal: 12,
    marginTop: 12,
  },
  categoryScroll: {
    flexGrow: 0,
    flexShrink: 0,
    marginTop: 14,
    marginBottom: 12,
  },
  categoryContent: {
    paddingHorizontal: 12,
    gap: 8,
    alignItems: 'center',
  },
  listScroll: {
    flex: 1,
  },
  categoryPill: {
    height: 36,
    paddingHorizontal: 16,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryPillSelected: {
    backgroundColor: colors.light.secondary[500],
  },
  categoryLabel: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 18,
  },
  categoryLabelSelected: {
    color: colors.light.neutral.white,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  list: {
    paddingHorizontal: 12,
    paddingTop: 16,
    paddingBottom: 32,
    gap: 12,
  },
  empty: {
    textAlign: 'center',
    marginTop: 40,
  },
})
