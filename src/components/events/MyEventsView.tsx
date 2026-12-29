import { LoadingState } from '@/components/ui/ContentState'
import { useTheme } from '@/hooks/use-theme'
import { comingSoon } from '@/components/ui/comingSoon'
import { useState } from 'react'
import { Image } from 'expo-image'
import { router } from 'expo-router'
import { Icon } from '@/components/ui/Icon'
import type { SymbolViewProps } from 'expo-symbols'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'

import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Text } from '@/components/ui/Text'
import { useAuthStore, useEventsStore } from '@/store'
import { colors } from '@/theme/colors'
import { shadows } from '@/theme/shadows'
import { useMyEvents } from '@/api/hooks'
import { daysRemaining } from './events.data'
import { TicketSheet } from './TicketSheet'
import type { Event } from '@/types/events'
import { initialsOf } from '@/lib/initials'
import { EmptyState } from '@/components/ui/EmptyState'
import {
  eventStartDate,
  eventStartTime,
  eventPriceLabel,
  eventImageUrl,
} from '@/lib/events/eventView'

type MySubTab = 'upcoming' | 'saved' | 'completed' | 'cancelled'

const SUB_TABS: { value: MySubTab; label: string }[] = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'saved', label: 'Saved' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
]

export function MyEventsView({
  onBrowseEvents,
}: {
  onBrowseEvents: () => void
}) {
  const theme = useTheme()
  const user = useAuthStore((s) => s.user)
  const reminderEnabled = useEventsStore((s) => s.reminderEnabled)
  const toggleReminder = useEventsStore((s) => s.toggleReminder)
  const toggleSave = useEventsStore((s) => s.toggleSave)

  // One server list per tab. Each tab loads its own events when first shown.
  const upcomingQuery = useMyEvents('upcoming')
  const savedQuery = useMyEvents('saved')
  const completedQuery = useMyEvents('completed')
  const cancelledQuery = useMyEvents('cancelled')
  const upcoming = upcomingQuery.data ?? []
  const saved = savedQuery.data ?? []
  const pastEvents = completedQuery.data ?? []
  const cancelled = cancelledQuery.data ?? []

  const [subTab, setSubTab] = useState<MySubTab>('upcoming')
  const [ticketEvent, setTicketEvent] = useState<Event | null>(null)

  return (
    <View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.subTabsScroll}
        contentContainerStyle={styles.subTabsRow}
      >
        {SUB_TABS.map((t) => {
          const active = subTab === t.value
          return (
            <Pressable
              key={t.value}
              style={[
                styles.subTabChip,
                { backgroundColor: theme.surface },
                active && styles.subTabChipActive,
              ]}
              onPress={() => setSubTab(t.value)}
            >
              <Text
                style={[
                  [styles.subTabText, { color: theme.textAlt }],
                  active && styles.subTabTextActive,
                ]}
              >
                {t.label}
              </Text>
            </Pressable>
          )
        })}
      </ScrollView>

      {subTab === 'upcoming' &&
        (upcomingQuery.isLoading ? (
          <LoadingState variant="card" count={2} />
        ) : upcoming.length > 0 ? (
          upcoming.map((event) => (
            <UpcomingCard
              key={event.id}
              event={event}
              reminderOn={reminderEnabled[event.id] ?? true}
              onToggleReminder={() => toggleReminder(event.id)}
              onViewTicket={() => setTicketEvent(event)}
            />
          ))
        ) : (
          <EmptyBlock
            icon="calendar"
            text="Events you RSVP to will show up here."
          />
        ))}

      {subTab === 'saved' &&
        (savedQuery.isLoading ? (
          <LoadingState variant="card" count={2} />
        ) : saved.length > 0 ? (
          saved.map((event) => (
            <SavedCard
              key={event.id}
              event={event}
              onRemove={() => toggleSave(event.id)}
            />
          ))
        ) : (
          <EmptyBlock
            icon="bookmark"
            text="Events you save will show up here."
          />
        ))}

      {subTab === 'completed' &&
        (completedQuery.isLoading ? (
          <LoadingState variant="card" count={2} />
        ) : pastEvents.length > 0 ? (
          pastEvents.map((pe) => (
            <Pressable
              key={pe.id}
              onPress={() => router.push(`/(events)/${pe.id}`)}
              accessibilityRole="button"
              accessibilityLabel={`View ${pe.title}`}
              style={[
                styles.completedCard,
                { backgroundColor: theme.brandSoft },
              ]}
            >
              <Text style={styles.completedEyebrow}>Session Ended</Text>
              <Text style={[styles.completedTitle, { color: theme.text }]}>
                {pe.title}
              </Text>
              <View style={styles.completedMetaRow}>
                <Icon
                  name="calendar"
                  size={12}
                  tintColor={colors.light.primary[500]}
                />
                <Text
                  style={[styles.completedMetaText, { color: theme.textMuted }]}
                >
                  {eventStartDate(pe)} · {eventStartTime(pe)}
                </Text>
              </View>
              <View style={styles.completedHostRow}>
                <Avatar
                  uri={undefined}
                  initials={initialsOf(pe.host)}
                  size="xs"
                />
                <Text
                  style={[styles.completedHostText, { color: theme.textAlt }]}
                >
                  Hosted by {pe.host}
                </Text>
              </View>
              <View style={styles.completedAttendeesRow}>
                <Icon
                  name="person.2.fill"
                  size={12}
                  tintColor={theme.textMuted}
                />
                <Text
                  style={[styles.completedMetaText, { color: theme.textMuted }]}
                >
                  {pe.attendeeCount} members attended
                </Text>
              </View>
              {pe.recordingAvailable && (
                <Button
                  title="Watch Recording"
                  variant="outline"
                  style={[
                    styles.watchButton,
                    { backgroundColor: theme.surface },
                  ]}
                  onPress={() => comingSoon('Recordings')}
                />
              )}
            </Pressable>
          ))
        ) : (
          <View style={styles.emptyWrap}>
            <EmptyIllustration />
            <EmptyState title="No completed events yet" />
            <Pressable onPress={onBrowseEvents} hitSlop={8}>
              <Text style={styles.browseLink}>Browse Events →</Text>
            </Pressable>
          </View>
        ))}

      {subTab === 'cancelled' &&
        (cancelled.length > 0 ? (
          cancelled.map((event) => <SavedCard key={event.id} event={event} />)
        ) : (
          <EmptyBlock
            icon="xmark.circle"
            text="Events you cancel will show up here."
          />
        ))}

      {ticketEvent && (
        <TicketSheet
          visible
          onClose={() => setTicketEvent(null)}
          event={ticketEvent}
          attendeeName={user?.displayName ?? ''}
        />
      )}
    </View>
  )
}

function UpcomingCard({
  event,
  reminderOn,
  onToggleReminder,
  onViewTicket,
}: {
  event: Event
  reminderOn: boolean
  onToggleReminder: () => void
  onViewTicket: () => void
}) {
  const theme = useTheme()
  const remaining = daysRemaining(event)
  return (
    <View
      style={[
        styles.upcomingCard,
        { backgroundColor: theme.surface },
        { backgroundColor: theme.surface },
      ]}
    >
      <View style={styles.upcomingImageWrap}>
        <Image
          source={{ uri: eventImageUrl(event) }}
          style={styles.upcomingImage}
          contentFit="cover"
        />
        <View
          style={[styles.registeredBadge, { backgroundColor: theme.success }]}
        >
          <Icon
            name="checkmark"
            size={10}
            tintColor={colors.light.neutral.white}
            weight="bold"
          />
          <Text style={styles.registeredBadgeText}>Registered</Text>
        </View>
        <View style={styles.countdownBadge}>
          <Icon name="clock" size={10} tintColor={colors.light.neutral.white} />
          <Text style={styles.countdownBadgeText}>
            {remaining} Days Remaining
          </Text>
        </View>
      </View>

      <View style={styles.upcomingBody}>
        <Text
          style={[styles.upcomingTitle, { color: theme.text }]}
          numberOfLines={2}
        >
          {event.title}
        </Text>
        <View style={styles.upcomingMetaRow}>
          <Icon
            name="calendar"
            size={13}
            tintColor={colors.light.primary[500]}
          />
          <Text style={[styles.upcomingMetaText, { color: theme.textMuted }]}>
            {eventStartDate(event)} · {eventStartTime(event)}
          </Text>
        </View>

        <Pressable style={styles.reminderRow} onPress={onToggleReminder}>
          <Icon
            name={reminderOn ? 'bell.fill' : 'bell.slash'}
            size={12}
            tintColor={reminderOn ? theme.success : theme.textSoft}
          />
          <Text style={[styles.reminderText, { color: theme.textMuted }]}>
            {reminderOn ? 'Reminder set · 24h before' : 'Reminder off'}
          </Text>
        </Pressable>

        <View style={styles.upcomingActionsRow}>
          <Pressable
            style={[styles.ticketButton, { borderColor: theme.border }]}
            onPress={onViewTicket}
          >
            <Icon name="square.grid.2x2" size={13} tintColor={theme.text} />
            <Text style={[styles.ticketButtonText, { color: theme.text }]}>
              View Ticket
            </Text>
          </Pressable>
          <Pressable
            style={[styles.cancelButton, { backgroundColor: theme.dangerSoft }]}
            onPress={() => router.push(`/(events)/${event.id}/cancel`)}
          >
            <Icon name="xmark" size={12} tintColor={theme.danger} />
            <Text style={[styles.cancelButtonText, { color: theme.danger }]}>
              Cancel RSVP
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  )
}

function SavedCard({
  event,
  onRemove,
}: {
  event: Event
  onRemove?: () => void
}) {
  const theme = useTheme()
  return (
    <Pressable
      style={[
        styles.savedCard,
        { backgroundColor: theme.surface },
        { backgroundColor: theme.surface },
      ]}
      onPress={() => router.push(`/(events)/${event.id}`)}
    >
      <Image
        source={{ uri: eventImageUrl(event) }}
        style={styles.savedThumb}
        contentFit="cover"
      />
      <View style={styles.savedInfo}>
        <Text
          style={[styles.savedTitle, { color: theme.text }]}
          numberOfLines={1}
        >
          {event.title}
        </Text>
        <View style={styles.savedMetaRow}>
          <Icon
            name="calendar"
            size={11}
            tintColor={colors.light.primary[500]}
          />
          <Text style={[styles.savedMetaText, { color: theme.textMuted }]}>
            {eventStartDate(event)} · {eventStartTime(event)}
          </Text>
        </View>
        <Text
          style={[
            [styles.savedPrice, { color: theme.text }],
            eventPriceLabel(event) === 'Free' && [
              styles.savedPriceFree,
              { color: theme.success },
            ],
          ]}
        >
          {eventPriceLabel(event) ?? 'Free'}
        </Text>
      </View>
      <View style={styles.savedActions}>
        <Pressable
          style={styles.savedRsvpButton}
          onPress={() => router.push(`/(events)/${event.id}/rsvp`)}
        >
          <Text style={styles.savedRsvpButtonText}>RSVP</Text>
        </Pressable>
        {onRemove && (
          <Pressable
            style={[
              styles.savedRemoveButton,
              { backgroundColor: theme.dangerSoft },
            ]}
            onPress={onRemove}
          >
            <Icon name="xmark" size={12} tintColor={theme.danger} />
          </Pressable>
        )}
      </View>
    </Pressable>
  )
}

function EmptyBlock({
  icon,
  text,
}: {
  icon: SymbolViewProps['name']
  text: string
}) {
  const theme = useTheme()
  return (
    <View
      style={[
        styles.pastEmptyCard,
        { backgroundColor: theme.surface },
        { backgroundColor: theme.surface },
      ]}
    >
      <Icon name={icon} size={26} tintColor={theme.textSoft} />
      <Text style={[styles.pastEmptyText, { color: theme.textSoft }]}>
        {text}
      </Text>
    </View>
  )
}

function EmptyIllustration() {
  return (
    <View style={styles.illustrationWrap}>
      <Icon name="doc.text" size={40} tintColor={colors.light.primary[300]} />
      <Icon
        name="xmark"
        size={9}
        tintColor={colors.light.primary[200]}
        style={styles.illustrationX}
      />
      <Icon
        name="circle"
        size={7}
        tintColor={colors.light.primary[200]}
        style={styles.illustrationDot}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  subTabsScroll: {
    flexGrow: 0,
    marginBottom: 16,
  },
  subTabsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingRight: 16,
  },
  subTabChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
  },
  subTabChipActive: {
    backgroundColor: colors.light.primary[500],
  },
  subTabText: {
    fontSize: 13,
    fontWeight: '600',
  },
  subTabTextActive: {
    color: colors.light.neutral.white,
  },
  upcomingCard: {
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 16,
    ...shadows.sm,
  },
  upcomingImageWrap: {
    height: 150,
  },
  upcomingImage: {
    ...StyleSheet.absoluteFill,
  },
  registeredBadge: {
    position: 'absolute',
    left: 12,
    top: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  registeredBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.light.neutral.white,
  },
  countdownBadge: {
    position: 'absolute',
    left: 12,
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  countdownBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.light.neutral.white,
  },
  upcomingBody: {
    padding: 16,
  },
  upcomingTitle: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 8,
  },
  upcomingMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  upcomingMetaText: {
    fontSize: 13,
  },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 14,
  },
  reminderText: {
    fontSize: 12,
  },
  upcomingActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  ticketButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderRadius: 999,
    paddingVertical: 11,
  },
  ticketButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  cancelButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 999,
    paddingVertical: 11,
  },
  cancelButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  savedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 12,
    ...shadows.sm,
  },
  savedThumb: {
    width: 72,
    height: 72,
  },
  savedInfo: {
    flex: 1,
    padding: 12,
    gap: 4,
  },
  savedTitle: {
    fontSize: 14,
    fontWeight: '500',
  },
  savedMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  savedMetaText: {
    fontSize: 12,
  },
  savedPrice: {
    fontSize: 13,
    fontWeight: '700',
  },
  savedPriceFree: {},
  savedActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingRight: 12,
  },
  savedRsvpButton: {
    backgroundColor: colors.light.primary[500],
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
  },
  savedRsvpButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.light.neutral.white,
  },
  savedRemoveButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  completedCard: {
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
  },
  completedEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.light.primary[500],
    marginBottom: 6,
  },
  completedTitle: {
    fontSize: 15,
    fontWeight: '500',
    marginBottom: 8,
  },
  completedMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  completedMetaText: {
    fontSize: 12,
  },
  completedHostRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  completedHostText: {
    fontSize: 12,
  },
  completedAttendeesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 14,
  },
  watchButton: {
    borderRadius: 999,
  },
  pastEmptyCard: {
    borderRadius: 18,
    paddingVertical: 32,
    alignItems: 'center',
    gap: 10,
  },
  pastEmptyText: {
    fontSize: 13,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 8,
  },
  illustrationWrap: {
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  illustrationX: {
    position: 'absolute',
    top: 4,
    right: 8,
  },
  illustrationDot: {
    position: 'absolute',
    bottom: 6,
    left: 10,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '500',
  },
  browseLink: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.light.primary[500],
  },
})
