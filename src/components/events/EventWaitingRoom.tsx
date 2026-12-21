import { Image } from 'expo-image'
import { Pressable, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { roomColors } from '@/components/learning/RoomChrome'
import { Icon } from '@/components/ui/Icon'
import { Text } from '@/components/ui/Text'
import { useCountdown } from '@/hooks/use-countdown'
import type { EventParticipant } from '@/types/events'

/** How many people to show as avatars before the "+N" chip. */
const PREVIEW_COUNT = 6

interface EventWaitingRoomProps {
  title: string
  hostName: string
  /** Already formatted, for example "Sat, 20 Dec · 7:00 PM". */
  dateLabel: string
  startsAt: Date
  participants: EventParticipant[]
  joining: boolean
  onJoin: () => void
  onLeave: () => void
}

/**
 * The waiting room before an event's live call. Same look as the learning session
 * waiting room; it shows the event's real participants and a countdown to the start.
 */
export function EventWaitingRoom({
  title,
  hostName,
  dateLabel,
  startsAt,
  participants,
  joining,
  onJoin,
  onLeave,
}: EventWaitingRoomProps) {
  const { minutes, seconds, isDone } = useCountdown(startsAt)
  const shown = participants.slice(0, PREVIEW_COUNT)
  const extra = participants.length - shown.length

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable
          style={styles.closeButton}
          onPress={onLeave}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Leave"
        >
          <Icon name="xmark" size={16} tintColor={roomColors.text} />
        </Pressable>
        <View style={styles.timerPill}>
          <Icon name="clock" size={12} tintColor={roomColors.text} />
          <Text style={styles.timerText}>
            {isDone
              ? 'Live now'
              : `Starts in ${minutes}:${String(seconds).padStart(2, '0')}`}
          </Text>
        </View>
      </View>

      <View style={styles.center}>
        <View style={styles.cameraCircle}>
          <Icon name="video.fill" size={30} tintColor={roomColors.text} />
        </View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>
          {hostName} · {dateLabel}
        </Text>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>
            PARTICIPANTS · {participants.length}
          </Text>
          {participants.length === 0 ? (
            <Text style={styles.names}>No one has joined yet</Text>
          ) : (
            <View style={styles.row}>
              {shown.map((p) =>
                p.avatarUrl ? (
                  <Image
                    key={p.id}
                    source={{ uri: p.avatarUrl }}
                    style={styles.avatar}
                  />
                ) : (
                  <View
                    key={p.id}
                    style={[
                      styles.avatar,
                      styles.avatarFallback,
                      { backgroundColor: p.color },
                    ]}
                  >
                    <Text style={styles.initials}>{p.initials}</Text>
                  </View>
                ),
              )}
              {extra > 0 && (
                <View style={[styles.avatar, styles.avatarFallback]}>
                  <Text style={styles.initials}>+{extra}</Text>
                </View>
              )}
              <Text style={styles.names} numberOfLines={1}>
                {shown.map((p) => p.name).join(', ')}
              </Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.footer}>
        <Pressable
          style={[styles.joinButton, joining && styles.disabled]}
          onPress={onJoin}
          disabled={joining}
          accessibilityRole="button"
          accessibilityLabel="Join live room"
        >
          <Icon name="video.fill" size={16} tintColor="#FFFFFF" />
          <Text style={styles.joinText}>
            {joining ? 'Joining…' : 'Join now'}
          </Text>
        </Pressable>
        <Pressable
          style={styles.leaveButton}
          onPress={onLeave}
          accessibilityRole="button"
          accessibilityLabel="Leave waiting room"
        >
          <Icon name="phone.down.fill" size={16} tintColor="#A5A0F5" />
          <Text style={styles.leaveText}>Leave waiting room</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: roomColors.bg,
    paddingHorizontal: 20,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: roomColors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: roomColors.surface,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  timerText: {
    color: roomColors.text,
    fontSize: 12,
    fontWeight: '600',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  cameraCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.25)',
    backgroundColor: 'rgba(102,96,224,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  title: {
    color: roomColors.text,
    fontSize: 20,
    fontWeight: '500',
    textAlign: 'center',
  },
  subtitle: {
    color: roomColors.textMuted,
    fontSize: 13,
    marginTop: 4,
    textAlign: 'center',
  },
  card: {
    marginTop: 32,
    backgroundColor: roomColors.surface,
    borderRadius: 18,
    padding: 16,
    width: '100%',
    gap: 10,
  },
  cardLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: roomColors.textSoft,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  avatarFallback: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: roomColors.text,
    fontSize: 10,
    fontWeight: '700',
  },
  names: {
    color: roomColors.textMuted,
    fontSize: 12,
    flexBasis: '100%',
  },
  footer: {
    gap: 12,
    paddingBottom: 16,
  },
  joinButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 999,
    paddingVertical: 16,
    backgroundColor: '#6660E0',
  },
  joinText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.6,
  },
  leaveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 999,
    paddingVertical: 16,
    backgroundColor: roomColors.surface,
  },
  leaveText: {
    color: '#A5A0F5',
    fontSize: 15,
    fontWeight: '700',
  },
})
