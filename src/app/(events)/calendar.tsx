import { LoadingState } from '@/components/ui/ContentState'
import { useTheme } from '@/hooks/use-theme'
import { useMemo, useState } from 'react'
import { Image } from 'expo-image'
import { router } from 'expo-router'
import { Icon } from '@/components/ui/Icon'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Text } from '@/components/ui/Text'
import { useEventCalendar, useMyEvents } from '@/api/hooks'
import type { EventCalendarDay } from '@/api/services/events.service'
import { useEventsStore } from '@/store'
import { colors } from '@/theme/colors'
import { shadows } from '@/theme/shadows'
import type { Event } from '@/types/events'
import { EmptyState } from '@/components/ui/EmptyState'
import { usePullToRefresh } from '@/hooks/usePullToRefresh'
import {
  eventStartTime,
  eventIsVirtual,
  eventImageUrl,
  eventDurationLabel,
  eventStart,
} from '@/lib/events/eventView'

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

function dayKey(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

/** The event's calendar day (YYYY-MM-DD) in the event's own timezone. */
function eventDayKey(event: Event): string {
  const date = eventStart(event)
  if (Number.isNaN(date.getTime())) return ''
  try {
    return new Intl.DateTimeFormat('en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      timeZone: event.timezone || undefined,
    }).format(date)
  } catch {
    return new Intl.DateTimeFormat('en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date)
  }
}

/** Groups events by YYYY-MM-DD from the calendar endpoint and the user's own events. Duplicates are dropped. */
function groupByDay(
  calendarDays: EventCalendarDay[],
  myEvents: Event[],
): Map<string, Event[]> {
  const byDay = new Map<string, Event[]>()
  const seen = new Map<string, Set<string>>()
  const add = (key: string, event: Event) => {
    if (!key || !event?.id) return
    let ids = seen.get(key)
    if (!ids) {
      ids = new Set()
      seen.set(key, ids)
    }
    if (ids.has(event.id)) return
    ids.add(event.id)
    byDay.set(key, [...(byDay.get(key) ?? []), event])
  }
  for (const d of calendarDays) {
    const key = d.date?.slice(0, 10)
    for (const event of d.events ?? []) add(key, event)
  }
  for (const event of myEvents) add(eventDayKey(event), event)
  return byDay
}

export default function EventCalendarScreen() {
  const theme = useTheme()
  const { refreshControl } = usePullToRefresh()
  const rsvpedEventIds = useEventsStore((s) => s.rsvpedEventIds)
  const now = new Date()
  const [viewDate, setViewDate] = useState(
    new Date(now.getFullYear(), now.getMonth(), 1),
  )
  const [selectedDay, setSelectedDay] = useState(now.getDate())

  const year = viewDate.getFullYear()
  const month = viewDate.getMonth()
  const monthParam = `${year}-${String(month + 1).padStart(2, '0')}`
  const eventsQuery = useEventCalendar(monthParam)
  const upcomingQuery = useMyEvents('upcoming')
  const savedQuery = useMyEvents('saved')
  const completedQuery = useMyEvents('completed')
  const upcomingEvents = useMemo(
    () => upcomingQuery.data ?? [],
    [upcomingQuery.data],
  )
  const upcomingIds = useMemo(
    () => new Set(upcomingEvents.map((e) => e.id)),
    [upcomingEvents],
  )
  const eventsLoading =
    eventsQuery.isLoading ||
    upcomingQuery.isLoading ||
    savedQuery.isLoading ||
    completedQuery.isLoading

  const eventsByDay = useMemo(
    () =>
      groupByDay(eventsQuery.data ?? [], [
        ...upcomingEvents,
        ...(savedQuery.data ?? []),
        ...(completedQuery.data ?? []),
      ]),
    [eventsQuery.data, upcomingEvents, savedQuery.data, completedQuery.data],
  )
  const eventsOnDay = (day: number): Event[] =>
    eventsByDay.get(dayKey(year, month, day)) ?? []

  const weeks = (() => {
    const firstWeekday = new Date(year, month, 1).getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const cells: (number | null)[] = Array.from(
      { length: firstWeekday },
      () => null,
    )
    for (let d = 1; d <= daysInMonth; d++) cells.push(d)
    while (cells.length % 7 !== 0) cells.push(null)
    const rows: (number | null)[][] = []
    for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7))
    return rows
  })()

  const dayStatus = (day: number) => {
    const dayEvents = eventsOnDay(day)
    const isRegistered = dayEvents.some(
      (e) => upcomingIds.has(e.id) || rsvpedEventIds.includes(e.id),
    )
    const isPast =
      new Date(year, month, day) <
      new Date(now.getFullYear(), now.getMonth(), now.getDate())
    if (isRegistered) return 'registered'
    if (dayEvents.length > 0) return 'available'
    if (isPast) return 'past'
    return 'none'
  }

  const selectedEvents = eventsOnDay(selectedDay)

  const changeMonth = (delta: number) => {
    setViewDate(new Date(year, month + delta, 1))
  }

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: theme.bgAlt },
        { backgroundColor: theme.bgAlt },
      ]}
      edges={['top', 'bottom']}
    >
      <View style={styles.header}>
        <Pressable
          style={[
            styles.circleButton,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
          onPress={() => router.back()}
        >
          <Icon name="chevron.left" size={18} tintColor={theme.text} />
        </Pressable>
        <Text variant="h3" style={styles.headerTitle}>
          Event Calendar
        </Text>
        <View
          style={[
            styles.circleButton,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
        />
      </View>

      <ScrollView
        refreshControl={refreshControl}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.monthNav}>
          <Pressable
            style={[
              styles.navButton,
              { backgroundColor: theme.surface },
              { backgroundColor: theme.surface },
            ]}
            onPress={() => changeMonth(-1)}
          >
            <Icon name="chevron.left" size={16} tintColor={theme.text} />
          </Pressable>
          <Text variant="h3">
            {MONTH_NAMES[month]} {year}
          </Text>
          <Pressable
            style={[
              styles.navButton,
              { backgroundColor: theme.surface },
              { backgroundColor: theme.surface },
            ]}
            onPress={() => changeMonth(1)}
          >
            <Icon name="chevron.right" size={16} tintColor={theme.text} />
          </Pressable>
        </View>

        <View style={styles.weekdaysRow}>
          {WEEKDAYS.map((w, i) => (
            <Text
              key={i}
              style={[styles.weekdayText, { color: theme.textSoft }]}
            >
              {w}
            </Text>
          ))}
        </View>

        {weeks.map((week, wi) => (
          <View key={wi} style={styles.weekRow}>
            {week.map((day, di) => {
              if (!day) return <View key={di} style={styles.dayCell} />
              const status = dayStatus(day)
              const isSelected = day === selectedDay
              return (
                <Pressable
                  key={di}
                  style={styles.dayCell}
                  onPress={() => setSelectedDay(day)}
                >
                  <View
                    style={[
                      styles.dayCircle,
                      status === 'available' && styles.dayAvailable,
                      status === 'past' && styles.dayPast,
                      isSelected && styles.daySelected,
                    ]}
                  >
                    <Text
                      style={[
                        [styles.dayText, { color: theme.text }],
                        status === 'available' && styles.dayTextAvailable,
                        status === 'past' && [
                          styles.dayTextPast,
                          { color: theme.textSoft },
                        ],
                        isSelected && styles.dayTextSelected,
                      ]}
                    >
                      {day}
                    </Text>
                  </View>
                </Pressable>
              )
            })}
          </View>
        ))}

        <View
          style={[
            styles.legendRow,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
        >
          <LegendDot color={colors.light.primary[500]} label="Registered" />
          <LegendDot color="#F7B98C" label="Available" />
          <LegendDot color={theme.danger} label="Full" />
          <LegendDot color={theme.textSoft} label="Past" />
        </View>

        <Text variant="h3" style={styles.sectionTitle}>
          Events on {MONTH_NAMES[month]} {selectedDay}
        </Text>

        {eventsLoading ? (
          <LoadingState variant="list" count={2} />
        ) : selectedEvents.length > 0 ? (
          selectedEvents.map((event) => (
            <CalendarEventRow key={event.id} event={event} />
          ))
        ) : (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: theme.surface },
              { backgroundColor: theme.surface },
            ]}
          >
            <Icon name="calendar" size={22} tintColor={theme.textSoft} />
            <EmptyState compact title="No Events on this Date" />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

function LegendDot({ color, label }: { color: string; label: string }) {
  const theme = useTheme()
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={[styles.legendLabel, { color: theme.textMuted }]}>
        {label}
      </Text>
    </View>
  )
}

function CalendarEventRow({ event }: { event: Event }) {
  const theme = useTheme()
  return (
    <Pressable
      style={[
        styles.eventRow,
        { backgroundColor: theme.surface },
        { backgroundColor: theme.surface },
      ]}
      onPress={() => router.push(`/(events)/${event.id}`)}
    >
      <Image
        source={{ uri: eventImageUrl(event) }}
        style={styles.eventThumb}
        contentFit="cover"
      />
      <View style={styles.eventInfo}>
        <Text
          style={[styles.eventTitle, { color: theme.text }]}
          numberOfLines={1}
        >
          {event.title}
        </Text>
        <Text style={[styles.eventMeta, { color: theme.textMuted }]}>
          {eventStartTime(event)} · {eventDurationLabel(event)}
        </Text>
        <Text style={styles.eventType}>
          {eventIsVirtual(event) ? 'Virtual' : 'In Person'}
        </Text>
      </View>
      <Icon name="chevron.right" size={14} tintColor={theme.textSoft} />
    </Pressable>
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
    paddingBottom: 12,
  },
  circleButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  navButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekdaysRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  weekdayText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  dayCell: {
    flex: 1,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayAvailable: {
    backgroundColor: 'rgba(247,185,140,0.35)',
  },
  dayPast: {
    backgroundColor: 'transparent',
  },
  daySelected: {
    backgroundColor: colors.light.primary[600],
  },
  dayText: {
    fontSize: 14,
    fontWeight: '600',
  },
  dayTextAvailable: {
    color: '#C2661C',
    fontWeight: '700',
  },
  dayTextPast: {},
  dayTextSelected: {
    color: colors.light.neutral.white,
    fontWeight: '800',
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 12,
    marginBottom: 24,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendLabel: {
    fontSize: 12,
  },
  sectionTitle: {
    marginBottom: 12,
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
    ...shadows.sm,
  },
  eventThumb: {
    width: 48,
    height: 48,
    borderRadius: 12,
  },
  eventInfo: {
    flex: 1,
  },
  eventTitle: {
    fontSize: 14,
    fontWeight: '500',
  },
  eventMeta: {
    fontSize: 12,
    marginTop: 2,
  },
  eventType: {
    fontSize: 12,
    color: colors.light.primary[500],
    fontWeight: '600',
    marginTop: 1,
  },
  emptyCard: {
    borderRadius: 16,
    paddingVertical: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyText: {
    fontSize: 13,
  },
})
