import { useEffect, useMemo, useState } from 'react'
import { Pressable, RefreshControl, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import AsyncStorage from '@react-native-async-storage/async-storage'

import { Avatar } from '@/components/ui/Avatar'
import { type TabItem } from '@/components/ui/Tabs'
import { SwipeTabs } from '@/components/ui/SwipeTabs'
import { Text } from '@/components/ui/Text'
import { EmptyState } from '@/components/ui/EmptyState'
import {
  BadgeGrid,
  DailyTaskList,
  FeaturedChallengeCard,
  WelcomeCard,
} from '@/components/challenges/ChallengeParts'
import { DailyCompleteModal } from '@/components/challenges/DailyCompleteModal'
import { toDailyTasks } from '@/components/challenges/challenges.data'
import {
  nextPlaceLabel,
  toChallengeBadge,
  toFeatured,
} from '@/components/challenges/rewards.mappers'
import {
  LeaderboardPodium,
  LeaderboardRow,
  toLeaderboardEntry,
  type LeaderboardEntry,
} from '@/components/leaderboard'
import { Button } from '@/components/ui/Button'
import {
  useBadges,
  useChallenges,
  useDailyRewards,
  useJoinChallenge,
  useLeaderboardPages,
  useRewardsSummary,
} from '@/api/hooks/rewards.hooks'
import type { LeaderboardPeriod } from '@/types/rewards'
import { useMyStreak } from '@/api/hooks/streaks.hooks'
import { useTheme } from '@/hooks/use-theme'
import { initialsOf } from '@/lib/initials'
import { useAuthStore } from '@/store/useAuthStore'
import { useUIStore } from '@/store/useUIStore'

type ChallengeTab = 'challenges' | 'leaderboard' | 'badges'

const PERIODS: { value: LeaderboardPeriod; label: string }[] = [
  { value: 'week', label: 'This week' },
  { value: 'month', label: 'This month' },
  { value: 'all', label: 'All time' },
]

const TABS: TabItem<ChallengeTab>[] = [
  { value: 'challenges', label: 'Challenges' },
  { value: 'leaderboard', label: 'Leaderboard' },
  { value: 'badges', label: 'Badges' },
]

const DAILY_BONUS_FALLBACK = 50

/** Time left until local midnight, as "14h 22m". */
function timeUntilReset(now: Date): string {
  const midnight = new Date(now)
  midnight.setHours(24, 0, 0, 0)
  const minutes = Math.max(
    0,
    Math.floor((midnight.getTime() - now.getTime()) / 60000),
  )
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}

function todayKey(now: Date): string {
  return now.toISOString().slice(0, 10)
}

export default function ChallengesScreen() {
  const theme = useTheme()
  const user = useAuthStore((s) => s.user)
  const openDrawer = useUIStore((s) => s.openDrawer)
  const [tab, setTab] = useState<ChallengeTab>('challenges')
  const [now, setNow] = useState(() => new Date())
  const [showComplete, setShowComplete] = useState(false)

  const summary = useRewardsSummary()
  const daily = useDailyRewards()
  const streak = useMyStreak()

  const tasks = useMemo(() => toDailyTasks(daily.data), [daily.data])
  const challengesQuery = useChallenges()
  const badgesQuery = useBadges()
  const joinChallenge = useJoinChallenge()
  const [period, setPeriod] = useState<LeaderboardPeriod>('month')
  const board = useLeaderboardPages(period)

  const challengeList = challengesQuery.data ?? []
  const activeChallenge =
    challengeList.find((c) => c.joined) ?? challengeList[0]
  const featured = activeChallenge ? toFeatured(activeChallenge) : null
  const badgeList = (badgesQuery.data ?? []).map(toChallengeBadge)

  const boardPages = board.data?.pages ?? []
  const entries = boardPages
    .flatMap((page) => page.entries)
    .map(toLeaderboardEntry)
    .filter((entry): entry is LeaderboardEntry => entry !== null)
  const myRank = boardPages[0]?.me ?? null
  const nextPlaceText = nextPlaceLabel(myRank)

  const bonusPoints = useMemo(() => {
    const bonus = daily.data?.bonus as { points?: unknown } | undefined
    return typeof bonus?.points === 'number'
      ? bonus.points
      : DAILY_BONUS_FALLBACK
  }, [daily.data])

  const taskPoints = tasks
    .filter((t) => t.done)
    .reduce((sum, t) => sum + t.points, 0)
  const allDone = tasks.length > 0 && tasks.every((t) => t.done)
  const rankThisMonth = summary.data?.rankThisMonth ?? null

  // Refresh the reset countdown every minute.
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(timer)
  }, [])

  // Show the "All 3 done" sheet once per day, the first time all tasks are complete.
  useEffect(() => {
    if (!allDone) return
    const key = `daily-complete-seen:${todayKey(now)}`
    let cancelled = false
    AsyncStorage.getItem(key).then((seen) => {
      if (cancelled || seen) return
      AsyncStorage.setItem(key, '1').catch(() => undefined)
      setShowComplete(true)
    })
    return () => {
      cancelled = true
    }
  }, [allDone, now])

  const refreshing =
    daily.isRefetching ||
    summary.isRefetching ||
    challengesQuery.isRefetching ||
    badgesQuery.isRefetching
  const refreshAll = () => {
    void summary.refetch()
    void daily.refetch()
    void challengesQuery.refetch()
    void badgesQuery.refetch()
    void board.refetch()
    void streak.refetch()
  }

  const dateLabel = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
  const firstName = user?.firstName ?? user?.displayName?.split(' ')[0] ?? ''

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.bgAlt }]}
      edges={['top']}
    >
      <View style={styles.header}>
        <View style={styles.hello}>
          <Pressable
            onPress={openDrawer}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Open menu"
          >
            <Avatar
              uri={user?.avatarUrl}
              initials={initialsOf(user?.displayName)}
              size="md"
            />
          </Pressable>
          <View>
            <Text style={[styles.helloText, { color: theme.text }]}>
              Hello {firstName} 👋
            </Text>
            <Text style={[styles.dateText, { color: theme.textMuted }]}>
              {dateLabel}
            </Text>
          </View>
        </View>
        <View style={[styles.streakPill, { backgroundColor: theme.surface }]}>
          <Text style={[styles.streakText, { color: theme.text }]}>
            {streak.data?.current ?? 0} 🔥
          </Text>
        </View>
      </View>

      <SwipeTabs
        tabs={TABS}
        value={tab}
        onChange={setTab}
        stretch
        scrollProps={{
          contentContainerStyle: styles.content,
          refreshControl: (
            <RefreshControl refreshing={refreshing} onRefresh={refreshAll} />
          ),
        }}
      >
        {(page) => (
          <>
            {page === 'challenges' ? (
              <>
                <WelcomeCard />
                {featured ? (
                  <FeaturedChallengeCard challenge={featured} />
                ) : null}
                {activeChallenge && !activeChallenge.joined ? (
                  <Button
                    title="Join challenge"
                    onPress={() => joinChallenge.mutate(activeChallenge.id)}
                    loading={joinChallenge.isPending}
                    style={styles.joinButton}
                  />
                ) : null}
                {tasks.length > 0 ? (
                  <DailyTaskList
                    tasks={tasks}
                    resetsIn={timeUntilReset(now)}
                    bonusPoints={bonusPoints}
                  />
                ) : daily.isPending ? null : (
                  <EmptyState title="No tasks today" />
                )}
              </>
            ) : null}

            {page === 'leaderboard' ? (
              <>
                <View style={styles.periodRow}>
                  {PERIODS.map((p) => (
                    <Pressable
                      key={p.value}
                      onPress={() => setPeriod(p.value)}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: period === p.value }}
                      style={[
                        styles.periodChip,
                        {
                          backgroundColor:
                            period === p.value
                              ? theme.brandText
                              : theme.surface,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          color: period === p.value ? '#FFFFFF' : theme.textAlt,
                          fontWeight: '600',
                        }}
                      >
                        {p.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                <LeaderboardPodium entries={entries} />
                <View style={styles.positionRow}>
                  <Text style={[styles.positionText, { color: theme.textAlt }]}>
                    {myRank?.place != null
                      ? `Your position: ${myRank.place}`
                      : 'Not ranked yet this period'}
                  </Text>
                  {nextPlaceText ? (
                    <Text
                      style={[styles.positionText, { color: theme.textMuted }]}
                    >
                      {nextPlaceText}
                    </Text>
                  ) : null}
                </View>
                {entries.length === 0 ? (
                  board.isPending ? null : (
                    <EmptyState title="No rankings yet" />
                  )
                ) : (
                  entries.map((entry, i) => (
                    <LeaderboardRow key={entry.id} entry={entry} rank={i + 1} />
                  ))
                )}
                {board.hasNextPage ? (
                  <Button
                    title="Load more"
                    variant="outline"
                    onPress={() => void board.fetchNextPage()}
                    loading={board.isFetchingNextPage}
                  />
                ) : null}
              </>
            ) : null}

            {page === 'badges' ? (
              badgeList.length > 0 ? (
                <>
                  <BadgeGrid badges={badgeList} />
                  <WelcomeCard
                    title="How challenges work"
                    body="Three small things a day. Do them and you'll earn points, climb the board, and collect a badge each month."
                  />
                </>
              ) : (
                <EmptyState title="No badges yet" />
              )
            ) : null}
          </>
        )}
      </SwipeTabs>

      <DailyCompleteModal
        visible={showComplete}
        onClose={() => setShowComplete(false)}
        taskPoints={taskPoints}
        bonusPoints={bonusPoints}
        totalPoints={
          typeof summary.data?.points === 'number' ? summary.data.points : null
        }
        monthRank={rankThisMonth}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
  },
  hello: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  helloText: { fontSize: 17, fontWeight: '700' },
  dateText: { fontSize: 13, marginTop: 2 },
  streakPill: {
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  streakText: { fontSize: 15, fontWeight: '600' },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  positionRow: { alignItems: 'center', marginBottom: 14, gap: 4 },
  periodRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 12,
  },
  periodChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  joinButton: { marginBottom: 16 },
  positionText: { fontSize: 14 },
})
