import { RsvpStatusCard } from '@/components/events/RsvpStatusCard'
import { Icon } from '@/components/ui/Icon'
import {
  PageError,
  PageLoading,
  PageNotFound,
} from '@/components/ui/PageStates'
import { useTheme } from '@/hooks/use-theme'
import { PostHtml } from '@/lib/html/postHtml'
import { Image } from 'expo-image'
import { router, useLocalSearchParams } from 'expo-router'
import type { SymbolViewProps } from 'expo-symbols'
import { useState } from 'react'
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { ApiError } from '@/api/client'
import {
  useDownloadCalendarFile,
  useEvent,
  useSaveEvent,
  useWaitlist,
} from '@/api/hooks'
import { seatsUrgent } from '@/components/events'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { SwipeTabs } from '@/components/ui/SwipeTabs'
import { Text } from '@/components/ui/Text'
import { usePullToRefresh } from '@/hooks/usePullToRefresh'
import {
  eventDurationLabel,
  eventEndTime,
  eventImageUrl,
  eventIsVirtual,
  eventPriceLabel,
  eventStartDate,
  eventStartTime,
  viewerIsGoing,
} from '@/lib/events/eventView'
import { initialsOf } from '@/lib/initials'
import { useEventsStore } from '@/store'
import { useUIStore } from '@/store/useUIStore'
import { colors } from '@/theme/colors'
import { shadows } from '@/theme/shadows'

type DetailTab = 'about' | 'agenda' | 'speakers' | 'requirements' | 'faq'

export default function EventDetailScreen() {
  const theme = useTheme()
  const { refreshControl } = usePullToRefresh()
  const { id } = useLocalSearchParams<{ id: string }>()
  const eventsQuery = useEvent(id)
  const event = eventsQuery.data
  const rsvpedEventIds = useEventsStore((s) => s.rsvpedEventIds)
  const savedEventIds = useEventsStore((s) => s.savedEventIds)
  const toggleSaveLocal = useEventsStore((s) => s.toggleSave)
  const [tab, setTab] = useState<DetailTab>('about')
  const [onWaitlist, setOnWaitlist] = useState(false)
  const saveMutation = useSaveEvent()
  const waitlistMutation = useWaitlist()
  const calendarMutation = useDownloadCalendarFile()
  const showToast = useUIStore((s) => s.showToast)

  if (eventsQuery.isPending) return <PageLoading />
  if (eventsQuery.isError) {
    return <PageError onRetry={() => eventsQuery.refetch()} />
  }
  if (!event) {
    return (
      <PageNotFound
        title="Event not found"
        description="This event may have been cancelled or removed."
        browseHref="/(events)"
        browseLabel="Browse events"
      />
    )
  }

  // The server's ticket counts too, so a paid or confirmed RSVP never shows RSVP again.
  const isGoing = rsvpedEventIds.includes(event.id) || viewerIsGoing(event)
  const capacity = event.capacity ?? 0
  // null means unlimited seats: no sold-out state and no progress bar.
  const unlimited = event.seatsRemaining === null
  const remaining = event.seatsRemaining ?? 0
  const progress = capacity > 0 ? Math.min(1, remaining / capacity) : 0
  const urgent = seatsUrgent(event)
  const isSaved = event.isSaved ?? savedEventIds.includes(event.id)
  const isFull = !isGoing && !unlimited && capacity > 0 && remaining <= 0

  const toggleSave = () =>
    saveMutation.mutate(
      { id: event.id, saved: !isSaved },
      {
        onSuccess: () => toggleSaveLocal(event.id),
        onError: (e) =>
          showToast(
            e instanceof ApiError ? e.message : "Couldn't update saved events.",
            'error',
          ),
      },
    )

  const toggleWaitlist = () =>
    waitlistMutation.mutate(
      { id: event.id, joining: !onWaitlist },
      {
        onSuccess: () => {
          setOnWaitlist((v) => !v)
          showToast(
            onWaitlist ? 'Left the waitlist.' : "You're on the waitlist.",
            'success',
          )
        },
        onError: (e) =>
          showToast(
            e instanceof ApiError ? e.message : "Couldn't update the waitlist.",
            'error',
          ),
      },
    )

  const addToCalendar = () =>
    calendarMutation.mutate(event.id, {
      onSuccess: (ics) => {
        Share.share({ title: `${event.title}.ics`, message: ics }).catch(() =>
          showToast("Couldn't open the calendar file.", 'error'),
        )
      },
      onError: () => showToast("Couldn't get the calendar file.", 'error'),
    })

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: theme.bgAlt },
        { backgroundColor: theme.bgAlt },
      ]}
      edges={['bottom']}
    >
      <SwipeTabs
        tabs={[
          { value: 'about', label: 'About' },
          {
            value: 'agenda',
            label: `Agenda ${event.agendaItems?.length ?? 0}`,
          },
          {
            value: 'speakers',
            label: `Speakers ${event.speakers?.length ?? 0}`,
          },
          {
            value: 'requirements',
            label: `What to bring ${event.whatToBring?.length ?? 0}`,
          },
          { value: 'faq', label: `FAQ ${event.faqs?.length ?? 0}` },
        ]}
        value={tab}
        onChange={setTab}
        stretch={false}
        tabsWrapper={(tabsEl) => (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.tabsScroll}
          >
            {tabsEl}
          </ScrollView>
        )}
        scrollProps={{ refreshControl: refreshControl }}
        header={
          <>
            <View style={styles.hero}>
              <Image
                source={{ uri: eventImageUrl(event) }}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
              />
              <SafeAreaView edges={['top']} style={styles.heroTopBar}>
                <Pressable
                  style={styles.backButton}
                  onPress={() => router.back()}
                >
                  <Icon
                    name="chevron.left"
                    size={18}
                    tintColor={colors.light.neutral.white}
                  />
                </Pressable>
              </SafeAreaView>
              <View style={styles.heroBottomBar}>
                {event.category && (
                  <View style={styles.heroBadge}>
                    <Text style={styles.heroBadgeText}>{event.category}</Text>
                  </View>
                )}
                <View style={[styles.heroBadge, styles.heroBadgePrimary]}>
                  <Icon
                    name={eventIsVirtual(event) ? 'video.fill' : 'person.fill'}
                    size={11}
                    tintColor={colors.light.neutral.white}
                  />
                  <Text style={styles.heroBadgeText}>
                    {eventIsVirtual(event) ? 'Virtual' : 'In-person'}
                  </Text>
                </View>
                <View style={styles.heroSpacer} />
                {event.goingLabel && (
                  <View style={styles.goingBadge}>
                    <Icon
                      name="person.2.fill"
                      size={11}
                      tintColor={colors.light.primary[500]}
                    />
                    <Text
                      style={[styles.goingBadgeText, { color: theme.text }]}
                    >
                      {event.goingLabel}
                    </Text>
                  </View>
                )}
              </View>
            </View>

            <View style={styles.body}>
              <Text variant="h2" style={styles.title}>
                {event.title}
              </Text>
              {event.organizerName && (
                <Text style={[styles.hostText, { color: theme.textMuted }]}>
                  Hosted by{' '}
                  <Text style={styles.hostName}>{event.organizerName}</Text>
                </Text>
              )}

              {event.myTicket && <RsvpStatusCard ticket={event.myTicket} />}

              <View style={styles.detailGrid}>
                <DetailPill
                  icon="calendar"
                  label="Date"
                  value={eventStartDate(event)}
                />
                <DetailPill
                  icon="clock"
                  label="Time"
                  value={eventStartTime(event)}
                />
                <DetailPill
                  icon="clock"
                  label="Ends"
                  value={eventEndTime(event) || '—'}
                />
                <DetailPill
                  icon="clock"
                  label="Duration"
                  value={eventDurationLabel(event) ?? '—'}
                />
                <DetailPill
                  icon="person.2"
                  label="Capacity"
                  value={capacity ? `${capacity} total` : '—'}
                />
                <DetailPill
                  icon="mappin"
                  label="Location"
                  value={
                    eventIsVirtual(event) ? 'Virtual' : (event.address ?? '—')
                  }
                />
                <DetailPill
                  icon="dollarsign"
                  label="Price"
                  value={eventPriceLabel(event) ?? 'Free'}
                />
              </View>

              {(unlimited || capacity > 0) && (
                <View
                  style={[
                    [styles.seatsCard, { backgroundColor: theme.successSoft }],
                    urgent && [
                      styles.seatsCardUrgent,
                      { backgroundColor: theme.dangerSoft },
                    ],
                  ]}
                >
                  <View style={styles.seatsRow}>
                    <Icon
                      name="person.2.fill"
                      size={14}
                      tintColor={urgent ? theme.danger : theme.success}
                    />
                    <Text
                      style={[
                        [styles.seatsLabel, { color: theme.success }],
                        urgent && [
                          styles.seatsLabelUrgent,
                          { color: theme.danger },
                        ],
                      ]}
                    >
                      {unlimited
                        ? 'Unlimited seats'
                        : `${remaining} seats remaining`}
                    </Text>
                  </View>
                  {!unlimited && (
                    <View style={styles.seatsBarRow}>
                      <View
                        style={[
                          styles.seatsBarTrack,
                          urgent && styles.seatsBarTrackUrgent,
                        ]}
                      >
                        <View
                          style={[
                            [
                              styles.seatsBarFill,
                              { backgroundColor: theme.success },
                            ],
                            urgent && [
                              styles.seatsBarFillUrgent,
                              { backgroundColor: theme.danger },
                            ],
                            { width: `${progress * 100}%` },
                          ]}
                        />
                      </View>
                      <Text
                        style={[styles.seatsTotal, { color: theme.textMuted }]}
                      >
                        {capacity}
                      </Text>
                    </View>
                  )}
                </View>
              )}

              {!!event.tags?.length && (
                <View style={styles.tagRow}>
                  {event.tags.map((tag) => (
                    <View key={tag} style={styles.tagChip}>
                      <Icon
                        name="tag"
                        size={11}
                        tintColor={colors.light.primary[500]}
                      />
                      <Text style={styles.tagText}>{tag}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </>
        }
      >
        {(page) => (
          <>
            <View style={styles.body}>
              <View style={styles.tabContent}>
                {page === 'about' && (
                  <PostHtml
                    body={event.description ?? ''}
                    color={theme.textAlt}
                    style={styles.description}
                  />
                )}

                {page === 'agenda' &&
                  (event.agendaItems ?? []).map((item, i) => (
                    <View
                      key={item.time + i}
                      style={[
                        styles.listRow,
                        { backgroundColor: theme.surface },
                        { backgroundColor: theme.surface },
                      ]}
                    >
                      <View style={styles.stepBubble}>
                        <Text style={styles.stepBubbleText}>{i + 1}</Text>
                      </View>
                      <Text
                        style={[styles.listRowText, { color: theme.textAlt }]}
                      >
                        {item.endTime
                          ? `${item.time} – ${item.endTime}`
                          : item.time}{' '}
                        — {item.title}
                      </Text>
                    </View>
                  ))}

                {page === 'speakers' &&
                  (event.speakers ?? []).map((speaker) => (
                    <View
                      key={speaker.name}
                      style={[
                        styles.speakerRow,
                        { backgroundColor: theme.surface },
                        { backgroundColor: theme.surface },
                      ]}
                    >
                      <Avatar initials={initialsOf(speaker.name)} size="sm" />
                      <View>
                        <Text
                          style={[styles.speakerName, { color: theme.text }]}
                        >
                          {speaker.name}
                        </Text>
                        <Text
                          style={[
                            styles.speakerRole,
                            { color: theme.textMuted },
                          ]}
                        >
                          {[speaker.type, speaker.role, speaker.company]
                            .filter(Boolean)
                            .join(' · ')}
                        </Text>
                      </View>
                    </View>
                  ))}

                {page === 'requirements' &&
                  (event.whatToBring && event.whatToBring.length > 0 ? (
                    event.whatToBring.map((req) => (
                      <View
                        key={req}
                        style={[
                          styles.listRow,
                          { backgroundColor: theme.surface },
                          { backgroundColor: theme.surface },
                        ]}
                      >
                        <Icon
                          name="checkmark"
                          size={14}
                          tintColor={theme.success}
                          weight="bold"
                        />
                        <Text
                          style={[styles.listRowText, { color: theme.textAlt }]}
                        >
                          {req}
                        </Text>
                      </View>
                    ))
                  ) : (
                    <Text
                      style={[styles.description, { color: theme.textAlt }]}
                    >
                      Nothing to bring — just show up!
                    </Text>
                  ))}

                {page === 'faq' &&
                  (event.faqs ?? []).map((faq) => (
                    <View
                      key={faq.question}
                      style={[
                        styles.faqCard,
                        { backgroundColor: theme.surface },
                        { backgroundColor: theme.surface },
                      ]}
                    >
                      <Text style={[styles.faqQuestion, { color: theme.text }]}>
                        {faq.question}
                      </Text>
                      <Text
                        style={[styles.faqAnswer, { color: theme.textMuted }]}
                      >
                        {faq.answer}
                      </Text>
                    </View>
                  ))}
              </View>
            </View>
          </>
        )}
      </SwipeTabs>

      <View
        style={[
          [styles.footer, { borderTopColor: theme.border }],
          { backgroundColor: theme.bg },
          { backgroundColor: theme.bg },
        ]}
      >
        {/* Attendees with a live room get the room; everyone else sees RSVP. */}
        {isGoing && event.hasLiveRoom ? (
          <Button
            title="Join live room"
            style={styles.footerButton}
            onPress={() => router.push(`/(events)/${event.id}/room`)}
          />
        ) : (
          <Button
            title={
              isGoing
                ? "✓ You're Going"
                : isFull
                  ? onWaitlist
                    ? 'Leave waitlist'
                    : 'Join waitlist'
                  : 'RSVP Now'
            }
            variant={isGoing ? 'outline' : 'primary'}
            style={styles.footerButton}
            loading={waitlistMutation.isPending}
            onPress={() =>
              isFull
                ? toggleWaitlist()
                : router.push(`/(events)/${event.id}/rsvp`)
            }
          />
        )}
        <Pressable
          style={styles.locationButton}
          onPress={toggleSave}
          accessibilityRole="button"
          accessibilityLabel={isSaved ? 'Unsave event' : 'Save event'}
        >
          <Icon
            name={isSaved ? 'bookmark.fill' : 'bookmark'}
            size={18}
            tintColor={colors.light.primary[500]}
          />
        </Pressable>
        <Pressable
          style={styles.locationButton}
          onPress={addToCalendar}
          accessibilityRole="button"
          accessibilityLabel="Add to calendar"
        >
          <Icon
            name="calendar.badge.plus"
            size={18}
            tintColor={colors.light.primary[500]}
          />
        </Pressable>
        <Pressable
          style={styles.locationButton}
          onPress={() =>
            router.push(
              eventIsVirtual(event)
                ? `/(events)/${event.id}/room`
                : `/(events)/${event.id}/venue`,
            )
          }
        >
          <Icon
            name={eventIsVirtual(event) ? 'video.fill' : 'mappin'}
            size={18}
            tintColor={colors.light.primary[500]}
          />
        </Pressable>
      </View>
    </SafeAreaView>
  )
}

function DetailPill({
  icon,
  label,
  value,
}: {
  icon: SymbolViewProps['name']
  label: string
  value: string
}) {
  const theme = useTheme()
  return (
    <View
      style={[
        styles.detailPill,
        { backgroundColor: theme.surface },
        { backgroundColor: theme.surface },
      ]}
    >
      <Icon name={icon} size={14} tintColor={colors.light.primary[500]} />
      <View>
        <Text style={[styles.detailLabel, { color: theme.textSoft }]}>
          {label}
        </Text>
        <Text style={[styles.detailValue, { color: theme.text }]}>{value}</Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  hero: {
    height: 280,
    justifyContent: 'space-between',
  },
  heroTopBar: {
    paddingHorizontal: 16,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  heroBottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 14,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  heroBadgePrimary: {
    backgroundColor: colors.light.primary[500],
  },
  heroBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.light.neutral.white,
  },
  heroSpacer: {
    flex: 1,
  },
  goingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  goingBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  title: {
    marginBottom: 6,
  },
  hostText: {
    fontSize: 14,
    marginBottom: 20,
  },
  hostName: {
    color: colors.light.primary[500],
    fontWeight: '500',
  },
  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 16,
  },
  detailPill: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  detailLabel: {
    fontSize: 11,
  },
  detailValue: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 1,
  },
  seatsCard: {
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
  },
  seatsCardUrgent: {},
  seatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  seatsLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
  seatsLabelUrgent: {},
  seatsBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  seatsBarTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(16,185,129,0.2)',
    overflow: 'hidden',
  },
  seatsBarTrackUrgent: {
    backgroundColor: 'rgba(239,68,68,0.15)',
  },
  seatsBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  seatsBarFillUrgent: {},
  seatsTotal: {
    fontSize: 12,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.light.primary[50],
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  tagText: {
    fontSize: 12,
    color: colors.light.primary[600],
  },
  tabsScroll: {
    flexGrow: 0,
    marginBottom: 16,
  },
  tabContent: {
    paddingBottom: 110,
    gap: 12,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  stepBubble: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.light.primary[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBubbleText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.light.primary[600],
  },
  listRowText: {
    flex: 1,
    fontSize: 14,
  },
  speakerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    padding: 12,
  },
  speakerName: {
    fontSize: 14,
    fontWeight: '500',
  },
  speakerRole: {
    fontSize: 12,
    marginTop: 1,
  },
  faqCard: {
    borderRadius: 14,
    padding: 14,
  },
  faqQuestion: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  faqAnswer: {
    fontSize: 13,
    lineHeight: 19,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  footerButton: {
    flex: 1,
    borderRadius: 999,
  },
  locationButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: colors.light.primary[200],
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
})
