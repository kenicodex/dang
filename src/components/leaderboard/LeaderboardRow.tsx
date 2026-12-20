import { StyleSheet, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { Image } from 'expo-image'
import { MOCK_AVATAR_SOURCES } from '@/api/mock/rewards.mock'

import { Avatar } from '@/components/ui/Avatar'
import { Text } from '@/components/ui/Text'
import { colors } from '@/theme/colors'
import type { LeaderboardEntry } from './leaderboard.data'
import { initialsOf } from '@/lib/initials'

interface LeaderboardRowProps {
  entry: LeaderboardEntry
  rank: number
}

/** Card gradients from the design: gold, slate and teal for the top three, coral for the member. */
const RANK_STYLE: Record<
  number,
  {
    gradient: [string, string]
    direction: 'diagonal' | 'vertical'
    medal: string
  }
> = {
  1: { gradient: ['#E2B86C', '#8A641E'], direction: 'diagonal', medal: '🥇' },
  2: { gradient: ['#4B5563', '#BCD3CC'], direction: 'vertical', medal: '🥈' },
  3: { gradient: ['#1E5C68', '#4E9CAA'], direction: 'diagonal', medal: '🥉' },
}

const OTHER_STYLE = {
  gradient: ['#E0806A', '#DE7B64'] as [string, string],
  direction: 'diagonal' as const,
}

const RING_COLORS = ['#F7D154', '#7BE495', '#FF6B6B', '#F59E0B'] as const
const POINTS_GREEN = '#16A34A'

export function LeaderboardRow({ entry, rank }: LeaderboardRowProps) {
  const style = RANK_STYLE[rank] ?? OTHER_STYLE
  const medal = RANK_STYLE[rank]?.medal

  return (
    <LinearGradient
      colors={style.gradient}
      start={{ x: 0, y: 0 }}
      end={style.direction === 'vertical' ? { x: 0, y: 1 } : { x: 1, y: 1 }}
      style={styles.row}
    >
      <LinearGradient
        colors={RING_COLORS}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.avatarRing}
      >
        <View style={styles.avatarInner}>
          {MOCK_AVATAR_SOURCES[entry.id] ? (
            <Image
              source={MOCK_AVATAR_SOURCES[entry.id]}
              style={styles.photo}
              contentFit="cover"
            />
          ) : (
            <Avatar
              uri={entry.avatarUrl}
              initials={initialsOf(entry.displayName)}
              size="md"
            />
          )}
        </View>
        <View style={styles.pointsBadge}>
          <Text style={styles.pointsBadgeText}>{entry.points}</Text>
        </View>
      </LinearGradient>

      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {entry.displayName}
        </Text>
        <Text style={styles.dang}>Dang: {entry.points}</Text>
      </View>

      {medal ? (
        <Text style={styles.medal}>{medal}</Text>
      ) : (
        <Text style={styles.rankText}>{ordinal(rank)}</Text>
      )}
    </LinearGradient>
  )
}

function ordinal(n: number) {
  const suffixes: Record<number, string> = { 1: 'st', 2: 'nd', 3: 'rd' }
  return `${n}${suffixes[n % 10] ?? 'th'}`
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 10,
  },
  avatarRing: {
    width: 54,
    height: 54,
    borderRadius: 27,
    padding: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInner: {
    width: 48,
    height: 48,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: colors.light.neutral.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photo: { width: 48, height: 48, borderRadius: 24 },
  pointsBadge: {
    position: 'absolute',
    right: -4,
    bottom: -2,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    backgroundColor: POINTS_GREEN,
  },
  pointsBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.light.neutral.white,
  },
  info: {
    flex: 1,
    gap: 4,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.light.neutral.white,
  },
  dang: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  medal: {
    fontSize: 22,
  },
  rankText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.light.neutral.white,
    paddingHorizontal: 4,
  },
})
