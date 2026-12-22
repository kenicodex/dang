import { TextInput } from '@/components/ui/AppText'
import { LoadingState } from '@/components/ui/ContentState'
import { useTheme } from '@/hooks/use-theme'
import { useMemo, useState } from 'react'
import { Image } from 'expo-image'
import { router } from 'expo-router'
import { Icon } from '@/components/ui/Icon'
import type { SymbolViewProps } from 'expo-symbols'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Text } from '@/components/ui/Text'
import { EmptyState } from '@/components/ui/EmptyState'
import { useEvents, useSaveEvent } from '@/api/hooks'
import { useEventsStore } from '@/store'
import { summarise } from '@/components/events/eventSummary'
import {
  FILTER_CATEGORIES,
  POPULAR_SEARCHES,
  seatsUrgent,
} from '@/components/events'
import { colors } from '@/theme/colors'
import { shadows } from '@/theme/shadows'
import type { Event } from '@/types/events'
import { usePullToRefresh } from '@/hooks/usePullToRefresh'
import {
  eventStartDate,
  eventDateParts,
  eventIsVirtual,
  eventImageUrl,
} from '@/lib/events/eventView'

type QuickFilter = 'All' | 'Today' | 'This Week' | 'This Month' | 'Virtual'

const QUICK_FILTERS: QuickFilter[] = [
  'All',
  'Today',
  'This Week',
  'This Month',
  'Virtual',
]

const FILTER_SECTIONS = [
  {
    key: 'location',
    label: 'Location',
    options: ['Lagos', 'Abuja', 'Virtual', 'Any'],
  },
  {
    key: 'price',
    label: 'Price',
    options: ['Free', 'Under ₦10,000', '₦10,000+'],
  },
  {
    key: 'datePosted',
    label: 'Date Posted',
    options: ['Today', 'This Week', 'This Month'],
  },
  {
    key: 'ageGroup',
    label: 'Age Group',
    options: ['18-24', '25-34', '35-44', '45+'],
  },
  {
    key: 'duration',
    label: 'Duration',
    options: ['<1 hr', '1-2 hrs', '2+ hrs'],
  },
]

function daysUntil(event: Event) {
  const start = new Date(event.startsAt)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  start.setHours(0, 0, 0, 0)
  return Math.round((start.getTime() - today.getTime()) / 86_400_000)
}

export default function EventSearchScreen() {
  const savedEventIds = useEventsStore((st) => st.savedEventIds)
  const saveMutation = useSaveEvent()
  // Reads the store at press time, so quick repeated taps toggle correctly.
  const toggleSaveEvent = (id: string) => {
    const saved = useEventsStore.getState().savedEventIds.includes(id)
    saveMutation.mutate({ id, saved: !saved })
  }
  const theme = useTheme()
  const { refreshControl } = usePullToRefresh()
  const [query, setQuery] = useState('')
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('All')
  const [filtersVisible, setFiltersVisible] = useState(false)
  const [category, setCategory] = useState<string | null>(null)
  const [expandedSection, setExpandedSection] = useState<string | null>(
    'category',
  )
  const [sectionValues, setSectionValues] = useState<Record<string, string>>({})

  const eventsQuery = useEvents()
  const events = eventsQuery.data?.items ?? []

  const results = useMemo(() => {
    return events.filter((event) => {
      const q = query.trim().toLowerCase()
      const matchesQuery =
        q.length === 0 ||
        event.title.toLowerCase().includes(q) ||
        event.category?.toLowerCase().includes(q) ||
        event.tags?.some((tag) => tag.toLowerCase().includes(q))

      const matchesQuick =
        quickFilter === 'All' ||
        (quickFilter === 'Virtual' && eventIsVirtual(event)) ||
        (quickFilter === 'Today' && daysUntil(event) === 0) ||
        (quickFilter === 'This Week' &&
          daysUntil(event) >= 0 &&
          daysUntil(event) <= 7) ||
        (quickFilter === 'This Month' && true)

      const matchesCategory =
        !category || event.category?.toLowerCase() === category.toLowerCase()

      return matchesQuery && matchesQuick && matchesCategory
    })
  }, [events, query, quickFilter, category])

  const toggleSection = (key: string) =>
    setExpandedSection((prev) => (prev === key ? null : key))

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
          style={[styles.circleButton, { backgroundColor: theme.surface }]}
          onPress={() => router.back()}
        >
          <Icon name="chevron.left" size={18} tintColor={theme.text} />
        </Pressable>

        <View
          style={[
            styles.searchBar,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
        >
          <Icon name="magnifyingglass" size={16} tintColor={theme.textSoft} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="search events, hangouts.."
            placeholderTextColor={theme.textSoft}
            value={query}
            onChangeText={setQuery}
            autoFocus
          />
        </View>

        <Pressable
          style={[
            [styles.circleButton, { backgroundColor: theme.surface }],
            filtersVisible && styles.circleButtonActive,
          ]}
          onPress={() => setFiltersVisible((v) => !v)}
        >
          <Icon
            name="line.3.horizontal.decrease"
            size={16}
            tintColor={filtersVisible ? colors.light.neutral.white : theme.text}
          />
        </Pressable>
      </View>

      {filtersVisible ? (
        <ScrollView
          refreshControl={refreshControl}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <Text variant="label" style={styles.filterByLabel}>
            Filter by
          </Text>

          {FILTER_SECTIONS.length >= 0 && (
            <View
              style={[
                styles.accordionCard,
                { backgroundColor: theme.surface },
                { backgroundColor: theme.surface },
              ]}
            >
              <Pressable
                style={styles.accordionHeader}
                onPress={() => toggleSection('category')}
              >
                <Text style={[styles.accordionTitle, { color: theme.text }]}>
                  Category
                </Text>
                <View style={styles.accordionHeaderRight}>
                  {category && (
                    <View style={styles.selectedPill}>
                      <Text style={styles.selectedPillText}>{category}</Text>
                    </View>
                  )}
                  <Icon
                    name={
                      expandedSection === 'category'
                        ? 'chevron.up'
                        : 'chevron.down'
                    }
                    size={13}
                    tintColor={theme.textSoft}
                  />
                </View>
              </Pressable>
              {expandedSection === 'category' && (
                <View
                  style={[styles.chipWrap, { borderTopColor: theme.border }]}
                >
                  {FILTER_CATEGORIES.map((c) => (
                    <Pressable
                      key={c}
                      style={[
                        [styles.filterChip, { backgroundColor: theme.bgAlt }],
                        category === c && styles.filterChipActive,
                      ]}
                      onPress={() =>
                        setCategory((prev) => (prev === c ? null : c))
                      }
                    >
                      <Text
                        style={[
                          [styles.filterChipText, { color: theme.textAlt }],
                          category === c && styles.filterChipTextActive,
                        ]}
                      >
                        {c}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
          )}

          {FILTER_SECTIONS.map((section) => (
            <View
              key={section.key}
              style={[
                styles.accordionCard,
                { backgroundColor: theme.surface },
                { backgroundColor: theme.surface },
              ]}
            >
              <Pressable
                style={styles.accordionHeader}
                onPress={() => toggleSection(section.key)}
              >
                <Text style={[styles.accordionTitle, { color: theme.text }]}>
                  {section.label}
                </Text>
                <View style={styles.accordionHeaderRight}>
                  {sectionValues[section.key] && (
                    <View style={styles.selectedPill}>
                      <Text style={styles.selectedPillText}>
                        {sectionValues[section.key]}
                      </Text>
                    </View>
                  )}
                  <Icon
                    name={
                      expandedSection === section.key
                        ? 'chevron.up'
                        : 'chevron.down'
                    }
                    size={13}
                    tintColor={theme.textSoft}
                  />
                </View>
              </Pressable>
              {expandedSection === section.key && (
                <View
                  style={[styles.chipWrap, { borderTopColor: theme.border }]}
                >
                  {section.options.map((option) => {
                    const active = sectionValues[section.key] === option
                    return (
                      <Pressable
                        key={option}
                        style={[
                          [styles.filterChip, { backgroundColor: theme.bgAlt }],
                          active && styles.filterChipActive,
                        ]}
                        onPress={() =>
                          setSectionValues((prev) => ({
                            ...prev,
                            [section.key]:
                              prev[section.key] === option ? '' : option,
                          }))
                        }
                      >
                        <Text
                          style={[
                            [styles.filterChipText, { color: theme.textAlt }],
                            active && styles.filterChipTextActive,
                          ]}
                        >
                          {option}
                        </Text>
                      </Pressable>
                    )
                  })}
                </View>
              )}
            </View>
          ))}

          <Text variant="label" style={styles.filterByLabel}>
            Popular searches
          </Text>
          <View style={[styles.chipWrap, { borderTopColor: theme.border }]}>
            {POPULAR_SEARCHES.map((term) => (
              <Pressable
                key={term}
                style={[
                  styles.popularChip,
                  { backgroundColor: theme.surface },
                  { backgroundColor: theme.surface },
                ]}
                onPress={() => {
                  setQuery(term)
                  setFiltersVisible(false)
                }}
              >
                <Text
                  style={[styles.popularChipText, { color: theme.textAlt }]}
                >
                  {term}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      ) : (
        <>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.quickFilterScroll}
          >
            {QUICK_FILTERS.map((f) => (
              <Pressable
                key={f}
                style={[
                  [styles.quickChip, { backgroundColor: theme.surface }],
                  quickFilter === f && styles.quickChipActive,
                ]}
                onPress={() => setQuickFilter(f)}
              >
                <Text
                  style={[
                    [styles.quickChipText, { color: theme.textAlt }],
                    quickFilter === f && styles.quickChipTextActive,
                  ]}
                >
                  {f}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          <View style={styles.resultsHeaderRow}>
            <Text style={[styles.resultsLabel, { color: theme.textMuted }]}>
              Search Results
            </Text>
            <Text style={styles.resultsCount}>{results.length} Found</Text>
          </View>

          <ScrollView
            refreshControl={refreshControl}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.resultsContent}
            showsVerticalScrollIndicator={false}
          >
            {eventsQuery.isLoading ? (
              <LoadingState variant="card" count={3} />
            ) : results.length > 0 ? (
              results.map((event) => (
                <SearchResultCard
                  key={event.id}
                  event={event}
                  saved={savedEventIds.includes(event.id)}
                  onToggleSave={() => toggleSaveEvent(event.id)}
                />
              ))
            ) : (
              <EmptyState
                icon={<SearchEmptyIcon />}
                title="No Result Found"
                description="Try adjusting your search to find what you are looking for"
              />
            )}
          </ScrollView>
        </>
      )}
    </SafeAreaView>
  )
}

function SearchResultCard({
  event,
  saved,
  onToggleSave,
}: {
  event: Event
  saved: boolean
  onToggleSave: () => void
}) {
  const theme = useTheme()
  const s = summarise(event)
  const isFree = s.price === 'Free'
  return (
    <Pressable
      style={[cardStyles.card, shadows.sm, { backgroundColor: theme.surface }]}
      onPress={() => router.push(`/(events)/${event.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`Open event ${event.title}`}
    >
      <View style={cardStyles.cover}>
        {eventImageUrl(event) ? (
          <Image
            source={{ uri: eventImageUrl(event) }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
          />
        ) : (
          <View style={[StyleSheet.absoluteFill, cardStyles.placeholder]}>
            <Icon
              name="calendar"
              size={24}
              tintColor={colors.light.primary[300]}
            />
          </View>
        )}
        <View style={cardStyles.scrim} />
        {event.startsAt ? (
          <View style={cardStyles.dateBlock}>
            <Text style={cardStyles.dateMonth}>
              {eventDateParts(event).month}
            </Text>
            <Text style={cardStyles.dateDay}>{eventDateParts(event).day}</Text>
          </View>
        ) : null}
        <Pressable
          style={cardStyles.saveButton}
          onPress={onToggleSave}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={saved ? 'Remove from saved' : 'Save event'}
        >
          <Icon
            name={saved ? 'bookmark.fill' : 'bookmark'}
            size={13}
            tintColor="#FFFFFF"
          />
        </Pressable>
      </View>

      <View style={cardStyles.body}>
        <Text
          style={[cardStyles.title, { color: theme.text }]}
          numberOfLines={2}
        >
          {event.title}
        </Text>
        <View style={cardStyles.meta}>
          <Icon name="clock" size={12} tintColor={colors.light.primary[500]} />
          <Text
            style={[cardStyles.metaText, { color: theme.textMuted }]}
            numberOfLines={1}
          >
            {s.when}
          </Text>
        </View>
        <View style={cardStyles.meta}>
          <Icon name="mappin" size={12} tintColor={colors.light.primary[500]} />
          <Text
            style={[cardStyles.metaText, { color: theme.textMuted }]}
            numberOfLines={1}
          >
            {s.where}
          </Text>
        </View>

        <View style={cardStyles.footer}>
          <View
            style={[
              cardStyles.pricePill,
              { backgroundColor: theme.brandSoft },
              isFree && cardStyles.pricePillFree,
            ]}
          >
            <Text
              style={[
                cardStyles.priceText,
                { color: isFree ? theme.success : theme.text },
              ]}
            >
              {s.price}
            </Text>
          </View>
          {s.capacity ? (
            <Text
              style={[
                cardStyles.capacityText,
                { color: s.capacity.urgent ? theme.danger : theme.textMuted },
              ]}
              numberOfLines={1}
            >
              {s.capacity.text}
            </Text>
          ) : null}
        </View>
      </View>
    </Pressable>
  )
}

const cardStyles = StyleSheet.create({
  card: {
    borderRadius: 18,
    overflow: 'hidden',
  },
  cover: {
    height: 120,
  },
  placeholder: {
    backgroundColor: colors.light.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(15,23,42,0.15)',
  },
  dateBlock: {
    position: 'absolute',
    left: 10,
    bottom: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignItems: 'center',
    minWidth: 44,
  },
  dateMonth: {
    color: colors.light.primary[600],
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  dateDay: {
    color: '#111827',
    fontSize: 17,
    fontWeight: '800',
    lineHeight: 20,
  },
  saveButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(15,23,42,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: 12,
    gap: 5,
  },
  title: {
    fontSize: 15,
    fontWeight: '500',
    lineHeight: 20,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 12,
    flexShrink: 1,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 4,
  },
  pricePill: {
    backgroundColor: colors.light.primary[50],
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  pricePillFree: {
    backgroundColor: 'rgba(52,211,153,0.15)',
  },
  priceText: {
    fontSize: 12,
    fontWeight: '800',
  },
  capacityText: {
    fontSize: 11,
    fontWeight: '600',
    flexShrink: 1,
  },
})

function SearchEmptyIcon() {
  const decorations: { name: SymbolViewProps['name']; style: object }[] = [
    { name: 'multiply', style: { top: -6, left: -46 } },
    { name: 'multiply', style: { bottom: -2, left: -30 } },
    { name: 'circle', style: { top: -18, right: -20 } },
  ]
  return (
    <View style={styles.emptyIconWrap}>
      {decorations.map((d, i) => (
        <Icon
          key={i}
          name={d.name}
          size={10}
          tintColor={colors.light.primary[200]}
          style={[styles.emptyIconDecor, d.style]}
        />
      ))}
      <View style={styles.emptyIconCircle}>
        <Icon
          name="magnifyingglass"
          size={30}
          tintColor={colors.light.primary[500]}
        />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
  },
  circleButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleButtonActive: {
    backgroundColor: colors.light.primary[500],
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 999,
    paddingHorizontal: 16,
    height: 40,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  filterByLabel: {
    marginBottom: 12,
    marginTop: 8,
  },
  accordionCard: {
    borderRadius: 16,
    marginBottom: 12,
    overflow: 'hidden',
  },
  accordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  accordionTitle: {
    fontSize: 15,
    fontWeight: '500',
  },
  accordionHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  selectedPill: {
    backgroundColor: colors.light.primary[100],
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  selectedPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.light.primary[600],
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderTopWidth: 1,
    paddingTop: 14,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
  },
  filterChipActive: {
    backgroundColor: colors.light.primary[500],
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  filterChipTextActive: {
    color: colors.light.neutral.white,
  },
  popularChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
  },
  popularChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  quickFilterScroll: {
    flexGrow: 0,
    flexShrink: 0,
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  quickChip: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    marginRight: 8,
  },
  quickChipActive: {
    backgroundColor: colors.light.primary[500],
  },
  quickChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  quickChipTextActive: {
    color: colors.light.neutral.white,
  },
  resultsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  resultsLabel: {
    fontSize: 13,
  },
  resultsCount: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.light.primary[500],
  },
  resultsContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 12,
  },
  resultCard: {
    flexDirection: 'row',
    borderRadius: 16,
    overflow: 'hidden',
    ...shadows.sm,
  },
  resultImageWrap: {
    width: 110,
  },
  resultBookmark: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultSeatsRow: {
    position: 'absolute',
    left: 8,
    bottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  resultSeatsDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  resultSeatsText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.light.neutral.white,
  },
  resultBody: {
    flex: 1,
    padding: 14,
    justifyContent: 'center',
    gap: 6,
  },
  resultTitle: {
    fontSize: 15,
    fontWeight: '500',
  },
  resultMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  resultMetaText: {
    fontSize: 12,
  },
  emptyIconWrap: {
    width: 100,
    height: 100,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  emptyIconCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 2,
    borderColor: colors.light.primary[300],
    backgroundColor: colors.light.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIconDecor: {
    position: 'absolute',
  },
})
