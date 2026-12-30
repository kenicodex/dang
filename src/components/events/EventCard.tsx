import { memo } from 'react'
import { useTheme } from '@/hooks/use-theme'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { Pressable, StyleSheet, View } from 'react-native'
import { Icon } from '@/components/ui/Icon'

import { Text } from '@/components/ui/Text'
import { colors } from '@/theme/colors'
import { shadows } from '@/theme/shadows'
import type { Event } from '@/types/events'
import { summarise, URGENT_SEATS } from './eventSummary'
import {
  eventDateParts,
  eventIsVirtual,
  eventImageUrl,
} from '@/lib/events/eventView'

interface EventCardProps {
  event: Event
  saved?: boolean
  /** True when the viewer has RSVP'd on this device, even if the list response omits it. */
  rsvped?: boolean
  onPress?: () => void
  onToggleSave?: () => void
  onRSVP?: () => void
  /** Past event: shows Attended instead of an RSVP button. */
  past?: boolean
  /** The viewer attended this past event. */
  attended?: boolean
}

function EventCardBase({
  event,
  saved,
  rsvped,
  onPress,
  onToggleSave,
  onRSVP,
  past,
  attended,
}: EventCardProps) {
  const theme = useTheme()
  const s = summarise(event)
  const isFree = s.price === 'Free'

  return (
    <Pressable
      style={[styles.card, shadows.sm, { backgroundColor: theme.surface }]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Open event ${event.title}`}
    >
      <View style={styles.cover}>
        {eventImageUrl(event) ? (
          <Image
            source={{ uri: eventImageUrl(event) }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
          />
        ) : (
          <View style={[StyleSheet.absoluteFill, styles.coverPlaceholder]}>
            <Icon
              name="calendar"
              size={32}
              tintColor={colors.light.primary[300]}
            />
          </View>
        )}
        <LinearGradient
          colors={['rgba(15,23,42,0)', 'rgba(15,23,42,0.55)']}
          style={StyleSheet.absoluteFill}
        />

        <View style={styles.coverTop}>
          <View style={styles.chips}>
            {event.category ? (
              <View style={styles.chip}>
                <Text style={styles.chipText}>{event.category}</Text>
              </View>
            ) : null}
            {eventIsVirtual(event) ? (
              <View style={styles.chip}>
                <Icon name="video.fill" size={11} tintColor="#FFFFFF" />
                <Text style={styles.chipText}>Virtual</Text>
              </View>
            ) : null}
            {event.isFeatured ? (
              <View style={[styles.chip, styles.chipAccent]}>
                <Text style={styles.chipText}>Featured</Text>
              </View>
            ) : null}
          </View>
          <Pressable
            style={styles.saveButton}
            onPress={onToggleSave}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={saved ? 'Remove from saved' : 'Save event'}
          >
            <Icon
              name={saved ? 'bookmark.fill' : 'bookmark'}
              size={15}
              tintColor="#FFFFFF"
            />
          </Pressable>
        </View>

        {event.startsAt ? (
          <View style={styles.dateBlock}>
            <Text style={styles.dateMonth}>{eventDateParts(event).month}</Text>
            <Text style={styles.dateDay}>{eventDateParts(event).day}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.body}>
        <Text style={[styles.title, { color: theme.text }]} numberOfLines={2}>
          {event.title}
        </Text>

        <View style={styles.meta}>
          <Icon name="clock" size={13} tintColor={colors.light.primary[500]} />
          <Text
            style={[styles.metaText, { color: theme.textMuted }]}
            numberOfLines={1}
          >
            {s.when}
          </Text>
        </View>
        <View style={styles.meta}>
          <Icon name="mappin" size={13} tintColor={colors.light.primary[500]} />
          <Text
            style={[styles.metaText, { color: theme.textMuted }]}
            numberOfLines={1}
          >
            {s.where}
          </Text>
        </View>
        {s.host ? (
          <View style={styles.meta}>
            <Icon
              name="person.2"
              size={13}
              tintColor={colors.light.primary[500]}
            />
            <Text
              style={[styles.metaText, { color: theme.textMuted }]}
              numberOfLines={1}
            >
              {s.host}
            </Text>
          </View>
        ) : null}

        <View style={[styles.divider, { backgroundColor: theme.border }]} />

        <View style={styles.footer}>
          <View style={styles.footerInfo}>
            <View style={styles.priceRow}>
              <View
                style={[
                  styles.pricePill,
                  { backgroundColor: theme.brandSoft },
                  isFree && styles.pricePillFree,
                ]}
              >
                <Text
                  style={[
                    styles.priceText,
                    { color: isFree ? theme.success : theme.text },
                  ]}
                >
                  {s.price}
                </Text>
              </View>
              {s.attendance ? (
                <Text style={[styles.attendance, { color: theme.textMuted }]}>
                  {s.attendance}
                </Text>
              ) : null}
            </View>
            {s.capacity ? (
              <View style={styles.capacityRow}>
                <View
                  style={[
                    styles.dot,
                    {
                      backgroundColor: s.capacity.urgent
                        ? theme.danger
                        : theme.success,
                    },
                  ]}
                />
                <Text
                  style={[
                    styles.capacityText,
                    {
                      color: s.capacity.urgent ? theme.danger : theme.textMuted,
                    },
                  ]}
                >
                  {s.capacity.text}
                </Text>
              </View>
            ) : null}
          </View>

          {past ? (
            attended ? (
              <View
                style={[styles.goingButton, { borderColor: theme.success }]}
              >
                <Icon
                  name="checkmark.circle.fill"
                  size={14}
                  tintColor={theme.success}
                />
                <Text style={[styles.goingText, { color: theme.success }]}>
                  Attended
                </Text>
              </View>
            ) : null
          ) : s.going || rsvped ? (
            <View style={[styles.goingButton, { borderColor: theme.success }]}>
              <Icon
                name="checkmark.circle.fill"
                size={14}
                tintColor={theme.success}
              />
              <Text style={[styles.goingText, { color: theme.success }]}>
                Going
              </Text>
            </View>
          ) : (
            <Pressable
              style={[styles.rsvpButton, { backgroundColor: theme.text }]}
              onPress={onRSVP}
              accessibilityRole="button"
              accessibilityLabel={s.waitlist ? 'Join waitlist' : 'RSVP'}
            >
              <Text style={[styles.rsvpText, { color: theme.bg }]}>
                {s.waitlist ? 'Join waitlist' : s.soldOut ? 'Sold out' : 'RSVP'}
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    </Pressable>
  )
}

export const EventCard = memo(EventCardBase)

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 16,
  },
  cover: {
    height: 150,
  },
  coverPlaceholder: {
    backgroundColor: colors.light.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    padding: 12,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
    marginRight: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(15,23,42,0.55)',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  chipAccent: {
    backgroundColor: colors.light.primary[500],
  },
  chipText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  saveButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(15,23,42,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateBlock: {
    position: 'absolute',
    left: 12,
    bottom: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
    minWidth: 52,
  },
  dateMonth: {
    color: colors.light.primary[600],
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  dateDay: {
    color: '#111827',
    fontSize: 20,
    fontWeight: '800',
    lineHeight: 24,
  },
  body: {
    padding: 14,
    gap: 6,
  },
  title: {
    fontSize: 16,
    fontWeight: '500',
    lineHeight: 21,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 13,
    flexShrink: 1,
  },
  divider: {
    height: 1,
    marginTop: 4,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 4,
  },
  footerInfo: {
    flex: 1,
    gap: 5,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pricePill: {
    backgroundColor: colors.light.primary[50],
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pricePillFree: {
    backgroundColor: 'rgba(52,211,153,0.15)',
  },
  priceText: {
    fontSize: 13,
    fontWeight: '800',
  },
  attendance: {
    fontSize: 12,
  },
  capacityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  capacityText: {
    fontSize: 12,
    fontWeight: '600',
  },
  rsvpButton: {
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  rsvpText: {
    fontSize: 13,
    fontWeight: '800',
  },
  goingButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1.5,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  goingText: {
    fontSize: 13,
    fontWeight: '800',
  },
})
