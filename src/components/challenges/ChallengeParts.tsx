import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { router } from 'expo-router'

import { Icon } from '@/components/ui/Icon'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'
import { colors } from '@/theme/colors'
import type {
  ChallengeBadge,
  DailyTask,
  FeaturedChallenge,
} from './challenges.data'

/** Dismissible intro card that links to the points explainer. */
export function WelcomeCard({
  emoji = '🌱',
  title = 'Welcome to challenges!',
  body = "Three small things a day. Do them and you'll earn points, climb the board, and collect a badge each month.",
}: {
  emoji?: string
  title?: string
  body?: string
}) {
  const theme = useTheme()
  const [hidden, setHidden] = useState(false)
  if (hidden) return null
  return (
    <View style={[styles.welcome, { borderColor: colors.light.primary[300] }]}>
      <Pressable
        style={styles.welcomeClose}
        onPress={() => setHidden(true)}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Dismiss"
      >
        <Icon name="xmark" size={12} tintColor={theme.text} />
      </Pressable>
      <Text style={styles.welcomeEmoji}>{emoji}</Text>
      <Text style={[styles.welcomeTitle, { color: colors.light.primary[800] }]}>
        {title}
      </Text>
      <Text style={[styles.welcomeBody, { color: colors.light.primary[600] }]}>
        {body}
      </Text>
      <Pressable
        style={styles.welcomeLink}
        onPress={() => router.push('/(account)/points-info')}
        accessibilityRole="link"
      >
        <Text
          style={[styles.welcomeLinkText, { color: colors.light.primary[700] }]}
        >
          HOW IT WORKS
        </Text>
        <Icon
          name="arrow.right"
          size={12}
          tintColor={colors.light.primary[700]}
        />
      </Pressable>
    </View>
  )
}

/** The featured challenge with a progress bar, shown in gold. */
export function FeaturedChallengeCard({
  challenge,
}: {
  challenge: FeaturedChallenge
}) {
  const progress =
    challenge.target > 0 ? Math.min(1, challenge.current / challenge.target) : 0
  return (
    <LinearGradient
      colors={['#7A5A12', '#D9A94F', '#E8B85A']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.featured}
    >
      <View style={styles.featuredTop}>
        <View style={styles.featuredEmojiTile}>
          <Text style={styles.featuredEmoji}>{challenge.emoji}</Text>
        </View>
        <View style={styles.featuredHead}>
          <Text style={styles.featuredEyebrow}>JULY CHALLENGE</Text>
          <Text style={styles.featuredTitle}>{challenge.title}</Text>
        </View>
      </View>
      <View style={styles.featuredTrack}>
        <View style={[styles.featuredFill, { width: `${progress * 100}%` }]} />
      </View>
      <View style={styles.featuredFooter}>
        <Text style={styles.featuredMeta}>
          {challenge.current} of {challenge.target} challenges
        </Text>
        {challenge.daysLeft !== null ? (
          <Text style={styles.featuredMeta}>
            {challenge.daysLeft} days left
          </Text>
        ) : null}
      </View>
    </LinearGradient>
  )
}

/** Today's three daily tasks with the points each one is worth. */
export function DailyTaskList({
  tasks,
  resetsIn,
  bonusPoints,
}: {
  tasks: DailyTask[]
  resetsIn: string
  bonusPoints: number
}) {
  const theme = useTheme()
  return (
    <View>
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
          JULY CHALLENGE
        </Text>
        <Text style={[styles.sectionMeta, { color: theme.textMuted }]}>
          Resets in {resetsIn}
        </Text>
      </View>
      {tasks.map((task) => {
        const fill = task.done ? 1 : Math.min(1, task.progress / task.goal)
        const barColor = task.done
          ? colors.light.semantic.success
          : colors.light.primary[400]
        const status = task.done
          ? 'Done'
          : task.progress > 0
            ? `${task.progress} of ${task.goal}`
            : 'Not started'
        return (
          <View
            key={task.id}
            style={[styles.taskCard, { backgroundColor: theme.surface }]}
          >
            <View style={styles.taskRow}>
              <View
                style={[
                  styles.taskIconTile,
                  { backgroundColor: theme.surfaceAlt },
                ]}
              >
                <Text style={styles.taskIcon}>{task.icon}</Text>
              </View>
              <View style={styles.taskBody}>
                <Text style={[styles.taskTitle, { color: theme.text }]}>
                  {task.title}
                </Text>
                <View
                  style={[styles.taskTrack, { backgroundColor: theme.border }]}
                >
                  <View
                    style={[
                      styles.taskFill,
                      { width: `${fill * 100}%`, backgroundColor: barColor },
                    ]}
                  />
                </View>
              </View>
            </View>
            <View style={styles.taskFooter}>
              <Text
                style={[
                  styles.taskStatus,
                  {
                    color: task.done
                      ? colors.light.semantic.success
                      : theme.textMuted,
                  },
                ]}
              >
                {status}
              </Text>
              <Text style={[styles.taskPoints, { color: theme.textMuted }]}>
                +{task.points} points
              </Text>
            </View>
          </View>
        )
      })}
      {tasks.length > 0 ? (
        <View
          style={[styles.bonus, { backgroundColor: colors.light.primary[50] }]}
        >
          <Text style={styles.bonusIcon}>🎁</Text>
          <Text
            style={[styles.bonusText, { color: colors.light.primary[700] }]}
          >
            Finish all {tasks.length} today for a{' '}
            <Text style={styles.bonusStrong}>+{bonusPoints} bonus</Text>
          </Text>
        </View>
      ) : null}
    </View>
  )
}

/** Background per month, from the design. */
const MONTH_TINT: Record<string, string> = {
  march: '#F0EFFE',
  april: '#FFF0EC',
  may: '#E6F5F0',
  june: '#FFF6E6',
  july: '#F5F4F0',
  august: '#FFFFFF',
}

/** Monthly badge grid: earned, in progress and locked states. */
export function BadgeGrid({ badges }: { badges: ChallengeBadge[] }) {
  const theme = useTheme()
  const earned = badges.filter((b) => b.earned).length
  return (
    <View>
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
          MONTHLY BADGES
        </Text>
        <Text style={[styles.sectionMeta, { color: theme.textMuted }]}>
          {earned} of {badges.length} earned
        </Text>
      </View>
      <View style={styles.badgeGrid}>
        {badges.map((badge) => {
          const locked = !badge.earned && !badge.progressLabel
          const inProgress = !badge.earned && !!badge.progressLabel
          const tint = MONTH_TINT[badge.month.toLowerCase()] ?? theme.surface
          return (
            <View
              key={badge.id}
              style={[
                styles.badgeCard,
                { backgroundColor: tint },
                inProgress && styles.badgeCardDashed,
              ]}
            >
              {locked ? (
                <Icon name="lock.fill" size={22} tintColor={theme.textSoft} />
              ) : (
                <Text style={styles.badgeEmoji}>
                  {badge.earned || inProgress ? badge.emoji : '🔒'}
                </Text>
              )}
              <Text
                style={[
                  styles.badgeMonth,
                  { color: locked ? theme.textSoft : theme.text },
                ]}
              >
                {badge.month}
              </Text>
              {badge.name ? (
                <Text style={[styles.badgeName, { color: theme.textMuted }]}>
                  {badge.name}
                </Text>
              ) : null}
              {locked ? (
                <Text style={[styles.badgeName, { color: theme.textSoft }]}>
                  Locked
                </Text>
              ) : null}
              {badge.progressLabel ? (
                <Text
                  style={[
                    styles.badgeProgress,
                    { color: colors.light.primary[600] },
                  ]}
                >
                  {badge.progressLabel}
                </Text>
              ) : null}
            </View>
          )
        })}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  welcome: {
    borderRadius: 18,
    borderWidth: 1,
    borderStyle: 'dashed',
    backgroundColor: colors.light.primary[50],
    padding: 18,
    marginBottom: 16,
  },
  welcomeClose: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  welcomeEmoji: { fontSize: 26, marginBottom: 8 },
  welcomeTitle: { fontSize: 20, fontWeight: '500', marginBottom: 8 },
  welcomeBody: { fontSize: 14, lineHeight: 21 },
  welcomeLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
  },
  welcomeLinkText: { fontSize: 12, fontWeight: '700', letterSpacing: 0.5 },
  featured: {
    borderRadius: 20,
    padding: 18,
    marginBottom: 22,
  },
  featuredTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  featuredEmojiTile: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featuredEmoji: { fontSize: 26 },
  featuredHead: { flex: 1 },
  featuredEyebrow: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 11,
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  featuredTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '500',
  },
  featuredTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.35)',
    overflow: 'hidden',
    marginTop: 18,
  },
  featuredFill: {
    height: 6,
    backgroundColor: '#FFFFFF',
  },
  featuredFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  featuredMeta: { color: 'rgba(255,255,255,0.9)', fontSize: 12 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionLabel: { fontSize: 12, letterSpacing: 0.6 },
  sectionMeta: { fontSize: 12 },
  taskCard: {
    borderRadius: 18,
    padding: 14,
    marginBottom: 10,
  },
  taskRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  taskIconTile: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskIcon: { fontSize: 20 },
  taskBody: { flex: 1, gap: 8 },
  taskTitle: { fontSize: 15, fontWeight: '500' },
  taskTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  taskFill: { height: 6, borderRadius: 3 },
  taskFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  taskStatus: { fontSize: 13 },
  taskPoints: { fontSize: 13 },
  bonus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    padding: 16,
    marginTop: 6,
    marginBottom: 20,
  },
  bonusIcon: { fontSize: 18 },
  bonusText: { fontSize: 14 },
  bonusStrong: { fontWeight: '700' },
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  badgeCard: {
    width: '48%',
    borderRadius: 18,
    padding: 16,
    minHeight: 120,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  badgeCardDashed: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(0,0,0,0.15)',
  },
  badgeEmoji: { fontSize: 22, marginBottom: 8 },
  badgeMonth: { fontSize: 16, fontWeight: '700' },
  badgeName: { fontSize: 12, marginTop: 2 },
  badgeProgress: { fontSize: 12, fontWeight: '600', marginTop: 4 },
})
