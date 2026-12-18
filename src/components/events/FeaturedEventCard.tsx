import { Image } from 'expo-image'
import { useTheme } from '@/hooks/use-theme'
import { Pressable, StyleSheet, View } from 'react-native'

import { Text } from '@/components/ui/Text'
import { colors } from '@/theme/colors'
import { shadows } from '@/theme/shadows'
import type { Event } from '@/types/events'
import {
  eventStartDate,
  eventStartTime,
  eventImageUrl,
} from '@/lib/events/eventView'

interface FeaturedEventCardProps {
  event: Event
  onPress?: () => void
  style?: object
}

export function FeaturedEventCard({
  event,
  onPress,
  style,
}: FeaturedEventCardProps) {
  const theme = useTheme()
  return (
    <Pressable
      style={[styles.card, { backgroundColor: theme.surface }, style]}
      onPress={onPress}
    >
      <View style={styles.imageWrap}>
        <Image
          source={{ uri: eventImageUrl(event) }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
        />
        {event.category && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{event.category}</Text>
          </View>
        )}
      </View>
      <View style={styles.body}>
        <Text style={[styles.title, { color: theme.text }]} numberOfLines={2}>
          {event.title}
        </Text>
        <Text style={[styles.date, { color: theme.textMuted }]}>
          {eventStartDate(event)} · {eventStartTime(event)}
        </Text>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: 18,
    overflow: 'hidden',
    ...shadows.sm,
  },
  imageWrap: {
    height: 100,
  },
  badge: {
    position: 'absolute',
    left: 10,
    top: 10,
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.light.neutral.white,
  },
  body: {
    padding: 12,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  date: {
    fontSize: 12,
  },
})
