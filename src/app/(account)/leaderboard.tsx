import { BackButton } from '@/components/ui/BackButton'
import { useTheme } from '@/hooks/use-theme'
import { useMemo } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Text } from '@/components/ui/Text'
import { LeaderboardPodium, LeaderboardRow } from '@/components/leaderboard'
import {
  toLeaderboardEntry,
  type LeaderboardEntry,
} from '@/components/leaderboard'
import { EmptyState } from '@/components/ui/EmptyState'
import { colors } from '@/theme/colors'
import { useLeaderboard } from '@/api/hooks/rewards.hooks'

export default function LeaderboardScreen() {
  const theme = useTheme()
  const { data, isPending, isError, refetch } = useLeaderboard({
    period: 'week',
    limit: 50,
  })
  const leaderboard = useMemo(() => {
    const rawEntries = Array.isArray(data?.entries) ? data.entries : []
    return rawEntries
      .map(toLeaderboardEntry)
      .filter((e): e is LeaderboardEntry => e !== null)
  }, [data])

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.headerRow}>
        <BackButton />
        <Text variant="h3" style={styles.title}>
          Leaderboard
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <LeaderboardPodium entries={leaderboard} />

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
