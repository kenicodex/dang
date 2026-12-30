import { useEffect } from 'react'
import { router } from 'expo-router'
import { FlashList } from '@shopify/flash-list'
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import {
  useAllMyEvents,
  useInfiniteEvents,
  useMyEvents,
  useSaveEvent,
} from '@/api/hooks'
import { EventCard } from '@/components/events'
import { LoadingState } from '@/components/ui/ContentState'
import { Icon } from '@/components/ui/Icon'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'
import { useEventsStore } from '@/store'

/** Events that have already happened, from GET /events?when=past. */
export default function PastEventsScreen() {
  const theme = useTheme()
  const pastQuery = useInfiniteEvents({ when: 'past' })
  const savedEventIds = useEventsStore((s) => s.savedEventIds)
  const toggleSave = useEventsStore((s) => s.toggleSave)
  const saveMutation = useSaveEvent()
  const events = pastQuery.data?.items ?? []
  // Events the viewer attended, from the server's completed list.
  const attendedQuery = useMyEvents('completed')
  const attendedIds = new Set((attendedQuery.data ?? []).map((e) => e.id))
  // Every event tied to the viewer, with no tab filter.
  const allMineQuery = useAllMyEvents()
  useEffect(() => {
    console.log('[events] GET /events/mine (no filter)', allMineQuery.data)
  }, [allMineQuery.data])
  useEffect(() => {
    if (!pastQuery.data || !allMineQuery.data) return
    const past = pastQuery.data.items.map((e) => e.id)
    const mine = allMineQuery.data.map((e) => e.id)
    const mineSet = new Set(mine)
    const pastSet = new Set(past)
    console.log('[events] compare past vs /events/mine (no filter)', {
      pastCount: past.length,
      mineCount: mine.length,
      inBoth: past.filter((id) => mineSet.has(id)),
      onlyInPast: past.filter((id) => !mineSet.has(id)),
      onlyInMine: mine.filter((id) => !pastSet.has(id)),
    })
  }, [pastQuery.data, allMineQuery.data])
  useEffect(() => {
    if (!pastQuery.data || !attendedQuery.data) return
    const past = pastQuery.data.items.map((e) => e.id)
    const completed = attendedQuery.data.map((e) => e.id)
    const pastSet = new Set(past)
    const completedSet = new Set(completed)
    console.log('[events] compare past vs completed', {
      pastCount: past.length,
      completedCount: completed.length,
      inBoth: past.filter((id) => completedSet.has(id)),
      onlyInPast: past.filter((id) => !completedSet.has(id)),
      onlyInCompleted: completed.filter((id) => !pastSet.has(id)),
    })
  }, [pastQuery.data, attendedQuery.data])
  useEffect(() => {
    console.log('[events] GET /events?when=past', pastQuery.data)
  }, [pastQuery.data])
  useEffect(() => {
    console.log('[events] GET /events/mine?tab=completed', attendedQuery.data)
  }, [attendedQuery.data])

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.bgAlt }]}
      edges={['top']}
    >
      <View style={styles.navRow}>
        <Pressable
          style={[styles.iconButton, { backgroundColor: theme.surface }]}
          onPress={() => router.back()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Icon name="chevron.left" size={18} tintColor={theme.text} />
        </Pressable>
        <Text variant="h3">Past events</Text>
        <View style={styles.spacer} />
      </View>

      {pastQuery.isPending ? (
        <View style={styles.loading}>
          <LoadingState variant="list" count={3} />
        </View>
      ) : (
        <FlashList
          data={events}
          onEndReached={() => {
            if (pastQuery.hasNextPage && !pastQuery.isFetchingNextPage) {
              void pastQuery.fetchNextPage()
            }
          }}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            pastQuery.isFetchingNextPage ? (
              <ActivityIndicator style={{ marginVertical: 16 }} />
            ) : null
          }
          keyExtractor={(event) => event.id}
          renderItem={({ item: event }) => (
            <EventCard
              event={event}
              saved={savedEventIds.includes(event.id)}
              past
              attended={attendedIds.has(event.id)}
              onPress={() => router.push(`/(events)/${event.id}`)}
              onToggleSave={() =>
                saveMutation.mutate(
                  { id: event.id, saved: !savedEventIds.includes(event.id) },
                  { onSuccess: () => toggleSave(event.id) },
                )
              }
              onRSVP={() => router.push(`/(events)/${event.id}`)}
            />
          )}
          contentContainerStyle={styles.content}
          ListEmptyComponent={
            <Text style={[styles.empty, { color: theme.textMuted }]}>
              No past events yet.
            </Text>
          }
        />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spacer: {
    width: 36,
    height: 36,
  },
  loading: {
    paddingHorizontal: 20,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  empty: {
    textAlign: 'center',
    marginTop: 40,
  },
})
