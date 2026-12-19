import { LoadingState } from '@/components/ui/ContentState'
import { Icon } from '@/components/ui/Icon'
import { useTheme } from '@/hooks/use-theme'
import { router, useLocalSearchParams } from 'expo-router'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useMemberProfile, useOpenSpacesIn } from '@/api/hooks/users.hooks'
import { SpaceCard } from '@/components/community/SpaceCard'
import { EmptyState } from '@/components/ui/EmptyState'
import { Text } from '@/components/ui/Text'
import { usePullToRefresh } from '@/hooks/usePullToRefresh'
import { colors } from '@/theme/colors'

export default function SpacesInCommonScreen() {
  const theme = useTheme()
  const { refreshControl } = usePullToRefresh()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { data: member } = useMemberProfile(id ?? '')
  const {
    data: openPages,
    isPending: spacesLoading,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useOpenSpacesIn(id ?? '')
  // Spaces this member is in that I am not in, as the server pages them.
  const openSpaces = openPages?.pages.flatMap((page) => page.items) ?? []
  console.log(openSpaces)

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: theme.bgAlt },
        { backgroundColor: theme.bgAlt },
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
          hitSlop={8}
        >
          <Icon name="chevron.left" size={18} tintColor={theme.text} />
        </Pressable>
        <Text variant="h3" style={styles.headerTitle}>
          Spaces you can join
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        refreshControl={refreshControl}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {spacesLoading ? (
          <LoadingState variant="card" count={3} />
        ) : openSpaces.length > 0 ? (
          <>
            {openSpaces.map((space) => (
              <SpaceCard
                key={space.id}
                space={space}
                onPress={() => router.push(`/(community)/channel/${space.id}`)}
              />
            ))}
            {hasNextPage && (
              <Pressable
                style={styles.loadMore}
                onPress={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                accessibilityRole="button"
              >
                <Text style={[styles.loadMoreText, { color: theme.brandText }]}>
                  {isFetchingNextPage ? 'Loading…' : 'Load more'}
                </Text>
              </Pressable>
            )}
          </>
        ) : (
          <EmptyState
            icon={
              <Icon
                name="person.2"
                size={36}
                tintColor={colors.light.primary[300]}
              />
            }
            title="No spaces to join"
            description={
              member
                ? `${member.displayName} isn't in any spaces you haven't joined.`
                : undefined
            }
          />
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  loadMore: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  loadMoreText: {
    fontWeight: '600',
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
    gap: 12,
  },
})
