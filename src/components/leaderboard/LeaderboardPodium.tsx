import { Image, type ImageSource } from 'expo-image'
import { useState } from 'react'
import { LayoutChangeEvent, StyleSheet, View } from 'react-native'

import { Avatar } from '@/components/ui/Avatar'
import { Text } from '@/components/ui/Text'
import { MOCK_AVATAR_SOURCES } from '@/api/mock/rewards.mock'
import { useTheme } from '@/hooks/use-theme'
import { initialsOf } from '@/lib/initials'
import type { LeaderboardEntry } from './leaderboard.data'

const PODIUM_SLOTS = [
  {
    rank: 3,
    ringColor: '#F9D6DE',
    art: require('@/assets/images/leaderboard/podium-3.svg'),
    ratio: 158 / 120,
  },
  {
    rank: 1,
    ringColor: '#F6F1B7',
    art: require('@/assets/images/leaderboard/podium-1.svg'),
    ratio: 185 / 120,
  },
  {
    rank: 2,
    ringColor: '#CFF3E0',
    art: require('@/assets/images/leaderboard/podium-2.svg'),
    ratio: 156 / 121,
  },
] as const

const AVATAR_SIZE = 76

/** Top three of the leaderboard: avatars and points above the 2 / 1 / 3 blocks. */
export function LeaderboardPodium({
  entries,
}: {
  entries: LeaderboardEntry[]
}) {
  const theme = useTheme()
  // Measure the parent width, so the blocks centre whatever padding the screen uses.
  const [width, setWidth] = useState(0)
  const onLayout = (e: LayoutChangeEvent) =>
    setWidth(e.nativeEvent.layout.width)
  const blockWidth = width / 3
  const top = entries.slice(0, 3)
  if (top.length === 0) return null

  return (
    <View style={styles.section} onLayout={onLayout}>
      <View style={styles.topRow}>
        {PODIUM_SLOTS.map(({ rank, ringColor }) => {
          const entry = top[rank - 1]
          if (!entry) return <View key={rank} style={{ width: blockWidth }} />
          const local = MOCK_AVATAR_SOURCES[entry.id]
          return (
            <View
              key={entry.id}
              style={[
                styles.slot,
                { width: blockWidth },
                // The middle (first place) sits higher than the two beside it.
                rank === 1 && styles.slotRaised,
              ]}
            >
              <View style={[styles.ring, { backgroundColor: ringColor }]}>
                {local ? (
                  <Image
                    source={local as ImageSource}
                    style={styles.photo}
                    contentFit="cover"
                  />
                ) : (
                  <Avatar
                    uri={entry.avatarUrl}
                    initials={initialsOf(entry.displayName)}
                    size="lg"
                  />
                )}
              </View>
              <Text
                style={[styles.name, { color: theme.text }]}
                numberOfLines={1}
              >
                {entry.displayName.split(' ')[0]}
              </Text>
              <View style={[styles.pill, { backgroundColor: theme.surface }]}>
                <Text style={[styles.pts, { color: theme.textAlt }]}>
                  {entry.points} pts
                </Text>
              </View>
            </View>
          )
        })}
      </View>

      <View style={styles.blocks}>
        {PODIUM_SLOTS.map(({ rank, art, ratio }) => (
          <Image
            key={rank}
            source={art as ImageSource}
            style={{ width: blockWidth, height: blockWidth * ratio }}
            contentFit="contain"
          />
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  section: { paddingTop: 24 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  slot: { alignItems: 'center', gap: 6 },
  slotRaised: { marginBottom: 28 },
  ring: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  photo: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
  },
  name: { fontSize: 14, fontWeight: '600' },
  pill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  pts: { fontSize: 12, fontWeight: '600' },
  blocks: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: 20,
  },
})
