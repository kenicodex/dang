import { EmptyState, LoadingState } from '@/components/ui'
import { Icon } from '@/components/ui/Icon'
import { SwipeTabs } from '@/components/ui/SwipeTabs'
import { useTheme } from '@/hooks/use-theme'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { router } from 'expo-router'
import { useState } from 'react'
import {
  ActivityIndicator,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useEvents, useInfiniteEvents, useSaveEvent } from '@/api/hooks'
import {
  EventCard,
  FeaturedEventCard,
  HOME_CATEGORIES,
  MyEventsView,
} from '@/components/events'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Text } from '@/components/ui/Text'
import { usePullToRefresh } from '@/hooks/usePullToRefresh'
import {
  eventImageUrl,
  eventStartDate,
  viewerIsGoing,
} from '@/lib/events/eventView'
import { initialsOf } from '@/lib/initials'
import { useAuthStore, useEventsStore, useUIStore } from '@/store'
import { colors } from '@/theme/colors'
import { shadows } from '@/theme/shadows'
import type { Event } from '@/types/events'

type DiscoverTab = 'discover' | 'myEvents'

export default function EventsScreen() {
  const theme = useTheme()
  const { refreshControl } = usePullToRefresh()
  const user = useAuthStore((s) => s.user)
  const openDrawer = useUIStore((s) => s.openDrawer)
  const savedEventIds = useEventsStore((s) => s.savedEventIds)
  const rsvpedEventIds = useEventsStore((s) => s.rsvpedEventIds)
  const firstName = user?.displayName?.split(' ')[0] ?? ''
  const eventsQuery = useInfiniteEvents()
  const events = eventsQuery.data?.items ?? []
  const pastQuery = useEvents({ when: 'past' })
  const pastEvents = pastQuery.data?.items ?? []
  const saveMutation = useSaveEvent()
  // Reads the store at press time, so quick repeated taps toggle correctly.
  // RSVP'd if made on this device, or the server says the viewer is going.
  const isRsvped = (event: Event) =>
    rsvpedEventIds.includes(event.id) ||
    event.rsvpStatus === 'yes' ||
    viewerIsGoing(event)
  const toggleSaveEvent = (id: string) => {
    const saved = useEventsStore.getState().savedEventIds.includes(id)
    saveMutation.mutate({ id, saved: !saved })
  }
  const FEATURED = events.find((e) => e.isFeatured) ?? events[0]
  const GRID = events.filter((e) => e.id !== FEATURED?.id).slice(0, 2)

  const [tab, setTab] = useState<DiscoverTab>('discover')
  const [category, setCategory] = useState('All')

  const upcoming = events.filter(
    (e) =>
      category === 'All' ||
      e.category?.toLowerCase() === category.replace(/s$/, '').toLowerCase(),
  )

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
        <Pressable onPress={openDrawer} hitSlop={8}>
          <Avatar
            uri={user?.avatarUrl}
            initials={initialsOf(firstName)}
            size="sm"
          />
        </Pressable>
        <Text variant="h3" style={styles.headerTitle}>
          Events
        </Text>
        <View
          style={[
            styles.headerIconsGroup,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
        >
          <Pressable
            style={styles.headerIcon}
            onPress={() => router.push('/(events)/calendar')}
          >
            <Icon name="calendar" size={16} tintColor={theme.text} />
          </Pressable>
          <Pressable
            style={styles.headerIcon}
            onPress={() => router.push('/(events)/search')}
          >
            <Icon name="magnifyingglass" size={16} tintColor={theme.text} />
          </Pressable>
        </View>
      </View>

      <SwipeTabs
        tabs={[
          { value: 'discover', label: 'Discover' },
          { value: 'myEvents', label: 'My Events' },
        ]}
        value={tab}
        onChange={setTab}
        stretch={false}
        style={styles.tabsRow}
      >
        {(page) => (
          <ScrollView
            refreshControl={refreshControl}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={200}
            onScroll={(e: NativeSyntheticEvent<NativeScrollEvent>) => {
              const { contentOffset, layoutMeasurement, contentSize } =
                e.nativeEvent
              // Load the next page once the user is within ~400px of the bottom.
              const nearEnd =
                contentOffset.y + layoutMeasurement.height >=
                contentSize.height - 400
              if (
                nearEnd &&
                eventsQuery.hasNextPage &&
                !eventsQuery.isFetchingNextPage
              ) {
                void eventsQuery.fetchNextPage()
              }
            }}
          >
            {page === 'discover' ? (
              <>
                {FEATURED && (
                  <Pressable
                    style={styles.featuredCard}
                    onPress={() => router.push(`/(events)/${FEATURED.id}`)}
                  >
                    <Image
                      source={{ uri: eventImageUrl(FEATURED) }}
                      style={StyleSheet.absoluteFill}
                      contentFit="cover"
                    />
                    <LinearGradient
                      colors={[
                        'rgba(15,23,42,0.85)',
                        'rgba(15,23,42,0.25)',
                        'rgba(15,23,42,0)',
                      ]}
                      start={{ x: 0, y: 1 }}
                      end={{ x: 0.7, y: 0 }}
                      style={StyleSheet.absoluteFill}
                    />
                    <Text style={styles.featuredEyebrow}>FEATURED</Text>
                    <Text style={styles.featuredTitle}>{FEATURED.title}</Text>
                    <View style={styles.featuredBottomRow}>
                      <Text style={styles.featuredMeta}>
                        {eventStartDate(FEATURED)} ·{' '}
                        {FEATURED.address ?? 'Virtual'}
                      </Text>
                      <Button
                        title="View"
                        size="sm"
                        onPress={() => router.push(`/(events)/${FEATURED.id}`)}
                        style={styles.featuredButton}
                      />
                    </View>
                  </Pressable>
                )}

                <View style={styles.sectionHeaderRow}>
                  <Text variant="h3">Upcoming Events</Text>
                  <Pressable
                    onPress={() => router.push('/(events)/search')}
                    hitSlop={8}
                  >
                    <Text style={styles.seeAllLink}>See all ›</Text>
                  </Pressable>
                </View>

                <ScrollView
                  keyboardShouldPersistTaps="handled"
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.categoryScroll}
                >
                  {HOME_CATEGORIES.map((c) => (
                    <Pressable
                      key={c}
                      style={[
                        [
                          styles.categoryChip,
                          { backgroundColor: theme.surface },
                        ],
                        category === c && styles.categoryChipActive,
                      ]}
                      onPress={() => setCategory(c)}
                    >
                      <Text
                        style={[
                          [styles.categoryChipText, { color: theme.textAlt }],
                          category === c && styles.categoryChipTextActive,
                        ]}
                      >
                        {c}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>

                {upcoming.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    saved={savedEventIds.includes(event.id)}
                    rsvped={isRsvped(event)}
                    onPress={() => router.push(`/(events)/${event.id}`)}
                    onToggleSave={() => toggleSaveEvent(event.id)}
                    onRSVP={() => router.push(`/(events)/${event.id}/rsvp`)}
                  />
                ))}
                {eventsQuery.isPending && (
                  <LoadingState variant="card" count={2} />
                )}
                {eventsQuery.isFetchingNextPage && (
                  <ActivityIndicator style={styles.pageLoader} />
                )}
                {!eventsQuery.isPending && upcoming.length === 0 && (
                  <EmptyState
                    compact
                    title="No events in this category yet"
                    description="Check back soon, or try another category."
                  />
                )}

                <View style={styles.sectionHeaderRow}>
                  <Text variant="h3">Featured Events</Text>
                  <Pressable
                    onPress={() => router.push('/(events)/search')}
                    hitSlop={8}
                  >
                    <Text style={styles.seeAllLink}>See all ›</Text>
                  </Pressable>
                </View>
                <View style={styles.gridRow}>
                  {GRID.map((event) => (
                    <FeaturedEventCard
                      key={event.id}
                      event={event}
                      onPress={() => router.push(`/(events)/${event.id}`)}
                    />
                  ))}
                </View>

                <View style={styles.sectionHeaderRow}>
                  <Text variant="h3">Past Events</Text>
                  <Pressable
                    hitSlop={8}
                    accessibilityRole="button"
                    onPress={() => router.push('/(events)/past')}
                  >
                    <Text style={styles.seeAllLink}>See all ›</Text>
                  </Pressable>
                </View>
                {pastEvents.length > 0 ? (
                  pastEvents
                    .slice(0, 3)
                    .map((event) => (
                      <EventCard
                        key={event.id}
                        event={event}
                        saved={savedEventIds.includes(event.id)}
                        rsvped={isRsvped(event)}
                        onPress={() => router.push(`/(events)/${event.id}`)}
                        onToggleSave={() => toggleSaveEvent(event.id)}
                        onRSVP={() => router.push(`/(events)/${event.id}/rsvp`)}
                      />
                    ))
                ) : (
                  <View
                    style={[
                      styles.pastEmptyCard,
                      { backgroundColor: theme.surface },
                      { backgroundColor: theme.surface },
                    ]}
                  >
                    <Icon name="star" size={26} tintColor={theme.textSoft} />
                    <Text
                      style={[styles.pastEmptyText, { color: theme.textSoft }]}
                    >
                      Your past events will appear here
                    </Text>
                  </View>
                )}
              </>
            ) : (
              <MyEventsView onBrowseEvents={() => setTab('discover')} />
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
    paddingBottom: 8,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
  },
  headerIconsGroup: {
    flexDirection: 'row',
    borderRadius: 999,
    padding: 3,
    gap: 2,
  },
  headerIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsRow: {
    paddingHorizontal: 20,
  },
  pageLoader: { marginVertical: 16 },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 100,
  },
  featuredCard: {
    height: 210,
    borderRadius: 20,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    padding: 16,
    ...shadows.md,
  },
  featuredEyebrow: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    color: colors.light.primary[300],
    marginBottom: 4,
  },
  featuredTitle: {
    fontSize: 20,
    fontWeight: '500',
    color: colors.light.neutral.white,
    marginBottom: 10,
  },
  featuredBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  featuredMeta: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
  },
  featuredButton: {
    borderRadius: 999,
    paddingHorizontal: 20,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 28,
    marginBottom: 12,
  },
  seeAllLink: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.light.primary[500],
  },
  categoryScroll: {
    flexGrow: 0,
    marginBottom: 16,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    marginRight: 8,
  },
  categoryChipActive: {
    backgroundColor: colors.light.primary[500],
  },
  categoryChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  categoryChipTextActive: {
    color: colors.light.neutral.white,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: 20,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 12,
  },
  pastEmptyCard: {
    borderRadius: 18,
    paddingVertical: 32,
    alignItems: 'center',
    gap: 10,
  },
  pastEmptyText: {
    fontSize: 13,
  },
})
