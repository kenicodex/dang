import React, { useState } from 'react'
import { useRouter } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'

import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Text } from '@/components/ui/Text'
import { useRemindMeMutation } from '@/api/hooks/spaces.hooks'
import { useTheme } from '@/hooks/use-theme'
import { useUIStore } from '@/store/useUIStore'
import type { PostLive } from '@/types/community'

// 135deg gradient from the design: top-left to bottom-right.
const LIVE_GRADIENT = ['#D23AED', '#E546E2'] as const

interface LiveRoomCardProps {
  live: PostLive
  spaceId: string
}

/**
 * Live session block shown on a host's post. Join works while the session is live and
 * the API says the viewer can join; once it ends, isLive is false and joining is closed.
 */
export function LiveRoomCard({ live, spaceId }: LiveRoomCardProps) {
  const theme = useTheme()
  const router = useRouter()
  const showToast = useUIStore((s) => s.showToast)
  const [remind, setRemind] = useState(!!live.remindMe)
  // Captured once per mount so render stays pure.
  const [mountedAt] = useState(() => Date.now())
  const remindMutation = useRemindMeMutation()

  const joinable = live.isLive && live.canJoin
  const upcoming =
    !live.isLive &&
    !!live.startsAt &&
    new Date(live.startsAt).getTime() > mountedAt
  const hostName = live.host?.displayName ?? 'Host'
  const members = live.joinedMembers ?? []

  const onJoin = () => {
    router.push(`/(circles)/${spaceId}/live/${live.eventId}`)
  }

  const onRemind = () => {
    const next = !remind
    setRemind(next)
    remindMutation.mutate(
      { id: spaceId, eventId: live.eventId, remind: next },
      {
        onSuccess: () =>
          showToast(next ? "We'll remind you" : 'Reminder off', 'success'),
        onError: () => {
          setRemind(!next)
          showToast('Could not update your reminder', 'error')
        },
      },
    )
  }

  if (live.isLive) {
    // Live posts get the highlighted block: red LIVE pill, white text, and a
    // translucent Join Live button on the right.
    return (
      <LinearGradient
        colors={LIVE_GRADIENT}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.liveBox}
      >
        <View style={styles.livePill}>
          <View style={styles.liveDot} />
          <Text style={styles.pillText}>LIVE</Text>
        </View>

        <Text style={styles.liveTitle}>{live.title}</Text>
        <Text style={styles.liveHost}>Hosted by {hostName}</Text>

        <View style={styles.liveFooter}>
          <View style={styles.liveMembers}>
            {members.slice(0, 3).map((member, i) => (
              <Avatar
                key={member.id ?? i}
                uri={member.avatarUrl ?? undefined}
                initials={member.displayName?.slice(0, 2) || '??'}
                size="xs"
                style={styles.liveMemberAvatar}
              />
            ))}
            <Text style={styles.liveCount}>{live.joinedCount} Listening</Text>
          </View>

          <Pressable
            onPress={onJoin}
            disabled={!joinable}
            accessibilityRole="button"
            accessibilityLabel="Join live room"
            style={[styles.joinButton, !joinable && styles.joinButtonOff]}
          >
            <Text style={styles.joinText}>Join Live</Text>
          </Pressable>
        </View>
      </LinearGradient>
    )
  }

  return (
    <View
      style={[
        styles.box,
        { borderColor: theme.border, backgroundColor: theme.surfaceAlt },
      ]}
    >
      <View style={styles.headerRow}>
        {live.isLive ? (
          <View style={[styles.pill, { backgroundColor: theme.danger }]}>
            <Text style={styles.pillText}>LIVE</Text>
          </View>
        ) : (
          <Text variant="caption">
            {upcoming ? 'Upcoming' : 'Session ended'}
          </Text>
        )}
        <Text variant="caption">{live.joinedCount} joined</Text>
      </View>

      <Text variant="h3" style={styles.title}>
        {live.title}
      </Text>
      <Text variant="caption">Hosted by {hostName}</Text>

      {members.length > 0 && (
        <View style={styles.membersRow}>
          {members.slice(0, 4).map((member, i) => (
            <Avatar
              key={member.id ?? i}
              uri={member.avatarUrl ?? undefined}
              initials={member.displayName?.slice(0, 2) || '??'}
              size="xs"
              style={[styles.memberAvatar, { borderColor: theme.surfaceAlt }]}
            />
          ))}
        </View>
      )}

      {live.isLive && (
        <Button
          title="Join live"
          onPress={onJoin}
          disabled={!joinable}
          size="sm"
        />
      )}
      {!live.isLive && upcoming && (
        <Button
          title={remind ? 'Reminder on' : 'Remind me'}
          variant={remind ? 'secondary' : 'primary'}
          onPress={onRemind}
          loading={remindMutation.isPending}
          size="sm"
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  liveBox: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    gap: 8,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: '#E5484D',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
  },
  liveTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '500',
    marginTop: 4,
  },
  liveHost: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 15,
  },
  liveFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  liveMembers: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  liveMemberAvatar: {
    marginRight: -8,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  liveCount: {
    color: '#FFFFFF',
    fontSize: 15,
    marginLeft: 14,
  },
  joinButton: {
    backgroundColor: 'rgba(255,255,255,0.28)',
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 999,
  },
  joinButtonOff: {
    opacity: 0.5,
  },
  joinText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  box: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    gap: 4,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  pill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  pillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  title: {
    fontSize: 15,
  },
  membersRow: {
    flexDirection: 'row',
    marginTop: 8,
    marginBottom: 8,
  },
  memberAvatar: {
    marginRight: -6,
    borderWidth: 2,
  },
})
