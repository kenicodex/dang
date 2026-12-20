import { useRouter } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'

import { useSpaceMeetings } from '@/api/hooks/spaces.hooks'
import type { SpaceMeeting } from '@/api/services/spaces.service'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'
import { colors } from '@/theme/colors'

/** Reads the fields the meetings list is documented to send, tolerating missing ones. */
function readMeeting(m: SpaceMeeting) {
  const raw = m as SpaceMeeting & {
    state?: string
    canJoin?: boolean
    host?: { displayName?: string } | null
  }
  return {
    id: m.id,
    title: m.title?.trim() || 'Live session',
    isLive: raw.state === 'live',
    canJoin: !!raw.canJoin,
    hostName: raw.host?.displayName,
    startsAt: m.startsAt ? new Date(m.startsAt) : undefined,
  }
}

function startLabel(date: Date | undefined) {
  if (!date || Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('en-US', {
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })
}

/**
 * Live and upcoming sessions for a space, shown above its feed so members can see
 * and join them. Renders nothing when there are none.
 */
export function LiveSessionsStrip({ spaceId }: { spaceId: string }) {
  const theme = useTheme()
  const router = useRouter()
  const { data: meetings = [] } = useSpaceMeetings(spaceId)

  const sessions = meetings.map(readMeeting)
  if (sessions.length === 0) return null

  return (
    <View style={styles.wrap}>
      <Text style={[styles.heading, { color: theme.textSoft }]}>
        Live &amp; upcoming
      </Text>
      {sessions.map((s) => (
        <View
          key={s.id}
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View style={styles.info}>
            <View style={styles.badgeRow}>
              <View
                style={[
                  styles.badge,
                  s.isLive
                    ? styles.badgeLive
                    : { backgroundColor: theme.surfaceAlt },
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    {
                      color: s.isLive
                        ? colors.light.neutral.white
                        : theme.textMuted,
                    },
                  ]}
                >
                  {s.isLive ? 'LIVE' : 'UPCOMING'}
                </Text>
              </View>
              {!s.isLive && !!s.startsAt && (
                <Text style={[styles.when, { color: theme.textMuted }]}>
                  {startLabel(s.startsAt)}
                </Text>
              )}
            </View>
            <Text
              style={[styles.title, { color: theme.text }]}
              numberOfLines={1}
            >
              {s.title}
            </Text>
            {!!s.hostName && (
              <Text
                style={[styles.host, { color: theme.textMuted }]}
                numberOfLines={1}
              >
                Hosted by {s.hostName}
              </Text>
            )}
          </View>
          <Pressable
            disabled={!s.canJoin}
            onPress={() => router.push(`/(circles)/${spaceId}/live/${s.id}`)}
            accessibilityRole="button"
            accessibilityLabel={`Join ${s.title}`}
            style={[styles.join, !s.canJoin && styles.joinOff]}
          >
            <Text style={styles.joinText}>
              {s.isLive ? 'Join' : 'Open soon'}
            </Text>
          </Pressable>
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 8,
  },
  heading: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
  },
  info: {
    flex: 1,
    gap: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeLive: {
    backgroundColor: '#EF4444',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  when: {
    fontSize: 12,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
  },
  host: {
    fontSize: 12,
  },
  join: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.light.primary[500],
  },
  joinOff: {
    opacity: 0.4,
  },
  joinText: {
    color: colors.light.neutral.white,
    fontSize: 13,
    fontWeight: '600',
  },
})
