import { BackButton } from '@/components/ui/BackButton'
import { useTheme } from '@/hooks/use-theme'
import { useMemo } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Avatar } from '@/components/ui/Avatar'
import { Text } from '@/components/ui/Text'
import { LeaderboardRow } from '@/components/leaderboard'
import type { LeaderboardEntry } from '@/components/leaderboard'
import { EmptyState } from '@/components/ui/EmptyState'
import { colors } from '@/theme/colors'
import { initialsOf } from '@/lib/initials'
import { useLeaderboard } from '@/api/hooks/rewards.hooks'

const PODIUM_ORDER = [
  { rank: 3, ringColor: '#F9D6DE' },
  { rank: 1, ringColor: '#F6F1B7' },
  { rank: 2, ringColor: '#CFF3E0' },
]

/**
 * Maps one API leaderboard item to a row. The spec publishes no response schema
 * for /rewards/leaderboard, so this reads the likely field names and skips
 * anything without an id.
 */
function toEntry(raw: unknown): LeaderboardEntry | null {
  if (!raw || typeof raw !== 'object') return null
  const item = raw as Record<string, unknown>
  const id = item.id ?? item.memberId
  if (typeof id !== 'string' || id.length === 0) return null
  const name =
    typeof item.displayName === 'string' ? item.displayName : 'Member'
  return {
    id,
    displayName: name,
    avatarUrl: typeof item.avatarUrl === 'string' ? item.avatarUrl : '',
    points: typeof item.points === 'number' ? item.points : 0,
  }
}

export default function LeaderboardScreen() {
  const theme = useTheme()
  const { data, isPending, isError, refetch } = useLeaderboard({
    period: 'week',
    limit: 50,
  })
  const leaderboard = useMemo(() => {
    const rawEntries = Array.isArray(data?.entries) ? data.entries : []
    return rawEntries
      .map(toEntry)
      .filter((e): e is LeaderboardEntry => e !== null)
  }, [data])
  const podium = leaderboard.slice(0, 3)

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.headerRow}>
        <BackButton />
        <Text variant="h3" style={styles.title}>
          Leaderboard
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.podiumSection}>
        <View style={styles.podiumTopRow}>
          {PODIUM_ORDER.map(({ rank, ringColor }) => {
            const entry = podium[rank - 1]
            if (!entry) return <View key={rank} style={styles.podiumSlot} />
            return (
              <View key={entry.id} style={styles.podiumSlot}>
                <View
                  style={[
                    styles.podiumAvatarRing,
                    { backgroundColor: ringColor },
                  ]}
                >
                  <Avatar
                    uri={entry.avatarUrl}
                    initials={initialsOf(entry.displayName)}
                    size="lg"
                  />
                </View>
                <Text
                  style={[styles.podiumName, { color: theme.text }]}
                  numberOfLines={1}
                >
                  {entry.displayName.split(' ')[0]}
                </Text>
                <View
                  style={[
                    styles.podiumPtsPill,
                    { backgroundColor: theme.surface },
                  ]}
                >
                  <Text
                    style={[styles.podiumPtsText, { color: theme.textAlt }]}
                  >
                    {entry.points} pts
                  </Text>
                </View>
              </View>
            )
          })}
        </View>

        <View style={styles.podiumBlocks}>
          <View style={[styles.podiumBlock, styles.podiumBlockSide]}>
            <Text style={styles.podiumBlockNumber}>3</Text>
          </View>
          <View style={[styles.podiumBlock, styles.podiumBlockCenter]}>
            <Text style={styles.podiumBlockNumber}>1</Text>
          </View>
          <View style={[styles.podiumBlock, styles.podiumBlockSide]}>
            <Text style={styles.podiumBlockNumber}>2</Text>
          </View>
        </View>
      </View>

      <View
        style={[
          styles.sheet,
          { backgroundColor: theme.bg },
          { backgroundColor: theme.bg },
        ]}
      >
        <Text variant="h3" style={styles.sheetTitle}>
          Leaderboard
        </Text>
        <ScrollView
          style={styles.scroll}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        >
          {isPending ? (
            <EmptyState title="Loading rankings…" />
          ) : isError ? (
            <EmptyState
              title="Couldn't load rankings"
              description="Check your connection and try again."
              actionLabel="Try again"
              onAction={() => refetch()}
            />
          ) : leaderboard.length === 0 ? (
            <EmptyState title="No rankings yet" />
          ) : (
            leaderboard.map((entry, i) => (
              <LeaderboardRow key={entry.id} entry={entry} rank={i + 1} />
            ))
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.light.primary[50],
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  title: {
    fontSize: 20,
  },
  headerSpacer: {
    width: 32,
    height: 32,
  },
  podiumSection: {
    paddingTop: 24,
  },
  podiumTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
  },
  podiumSlot: {
    alignItems: 'center',
    width: 96,
    gap: 6,
  },
  podiumAvatarRing: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  podiumName: {
    fontSize: 14,
    fontWeight: '700',
  },
  podiumPtsPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  podiumPtsText: {
    fontSize: 12,
    fontWeight: '600',
  },
  podiumBlocks: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: 20,
    paddingHorizontal: 20,
  },
  podiumBlock: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 16,
    height: 90,
  },
  podiumBlockSide: {
    backgroundColor: colors.light.primary[300],
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    borderTopWidth: 8,
    borderTopColor: colors.light.primary[200],
  },
  podiumBlockCenter: {
    backgroundColor: colors.light.primary[600],
    height: 130,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    borderTopWidth: 10,
    borderTopColor: colors.light.primary[400],
    zIndex: 1,
  },
  podiumBlockNumber: {
    fontSize: 36,
    // Line height must be at least the font size, or the Text's default body line height clips the digits.
    lineHeight: 44,
    textAlign: 'center',
    includeFontPadding: false,
    fontWeight: '800',
    color: colors.light.neutral.white,
  },
  sheet: {
    flex: 1,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -16,
    paddingTop: 24,
    width: '100%',
  },
  sheetTitle: {
    fontSize: 20,
    alignSelf: 'center',
  },
  scroll: {
    flex: 1,
    width: '100%',
  },
  positionPill: {
    alignSelf: 'center',
    marginTop: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  positionPillText: {
    fontSize: 13,
    fontWeight: '600',
  },
  list: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
    gap: 12,
  },
})
