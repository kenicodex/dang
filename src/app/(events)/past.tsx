import { router } from 'expo-router'
import { FlashList } from '@shopify/flash-list'
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useInfiniteEvents, useSaveEvent } from '@/api/hooks'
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
