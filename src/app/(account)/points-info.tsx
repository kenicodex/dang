import { ScrollView, StyleSheet, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { SafeAreaView } from 'react-native-safe-area-context'

import { BackHeader } from '@/components/ui/BackButton'
import { Text } from '@/components/ui/Text'
import { useRewardsSummary } from '@/api/hooks/rewards.hooks'
import { useTheme } from '@/hooks/use-theme'
import { colors } from '@/theme/colors'

const THINGS = [
  {
    emoji: '🔥',
    title: 'Your streak',
    description:
      "Days in a row you've checked in. Miss a day and it goes back to zero.",
  },
  {
    emoji: '⭐',
    title: 'Your points',
    description:
      'Everything you do adds up. Points never reset and they decide your leaderboard place.',
  },
  {
    emoji: '🎯',
    title: 'Your challenges',
    description:
      "Three small goals a day. Finish enough in a month and you earn that month's badge.",
  },
]

const EARNS = [
  { emoji: '✅', title: 'Daily check-in', limit: 'Once a day' },
  { emoji: '🙏', title: 'Read the daily prayer', limit: 'Once a day' },
  { emoji: '✍️', title: 'Post in a Space', limit: 'Up to 3 a day' },
  { emoji: '💬', title: 'Reply to a post', limit: 'Up to 5 a day' },
  {
    emoji: '💜',
    title: 'Someone reacts to your post',
    limit: 'Up to 20 a day',
  },
  { emoji: '🎙️', title: 'Join a live room', limit: 'Up to 2 a day' },
  { emoji: '🤝', title: 'New connection accepted', limit: 'Up to 5 a day' },
  { emoji: '🎟️', title: 'Attend an event', limit: '' },
  { emoji: '📖', title: 'Finish a course lesson', limit: '' },
  { emoji: '🎓', title: 'Finish a whole course', limit: '' },
]

const POINTS_PER_ACTION = 5

export default function PointsInfoScreen() {
  const theme = useTheme()
  const summary = useRewardsSummary()
  const points =
    typeof summary.data?.points === 'number' ? summary.data.points : null
  const rankThisMonth =
    typeof summary.data?.rankThisMonth === 'number'
      ? summary.data.rankThisMonth
      : null

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.bgAlt }]}
      edges={['top', 'bottom']}
    >
      <BackHeader title="How points work" />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={['#3B33C9', '#7068EA']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.pointsCard}
        >
          <View style={styles.pointsGlow} pointerEvents="none" />
          <Text style={styles.pointsLabel}>YOUR POINTS</Text>
          <Text style={styles.pointsValue}>
            {points !== null ? points.toLocaleString() : '—'}
          </Text>
          {rankThisMonth !== null ? (
            <Text style={styles.pointsMeta}>
              {rankThisMonth}
              {ordinalSuffix(rankThisMonth)} this month
            </Text>
          ) : null}
        </LinearGradient>

        <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
          THREE DIFFERENT THINGS
        </Text>
        {THINGS.map((thing) => (
          <View
            key={thing.title}
            style={[styles.thingCard, { backgroundColor: theme.surface }]}
          >
            <View
              style={[styles.iconTile, { backgroundColor: theme.surfaceAlt }]}
            >
              <Text style={styles.iconEmoji}>{thing.emoji}</Text>
            </View>
            <View style={styles.thingText}>
              <Text style={[styles.thingTitle, { color: theme.text }]}>
                {thing.title}
              </Text>
              <Text style={[styles.thingDesc, { color: theme.textMuted }]}>
                {thing.description}
              </Text>
            </View>
          </View>
        ))}

        <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
          WHAT EARNS POINTS
        </Text>
        {EARNS.map((rule) => (
          <View
            key={rule.title}
            style={[styles.ruleRow, { backgroundColor: theme.surface }]}
          >
            <View
              style={[styles.iconTile, { backgroundColor: theme.surfaceAlt }]}
            >
              <Text style={styles.iconEmoji}>{rule.emoji}</Text>
            </View>
            <View style={styles.ruleText}>
              <Text style={[styles.ruleTitle, { color: theme.text }]}>
                {rule.title}
              </Text>
              {rule.limit ? (
                <Text style={[styles.ruleLimit, { color: theme.textMuted }]}>
                  {rule.limit}
                </Text>
              ) : null}
            </View>
            <Text
              style={[styles.rulePoints, { color: colors.light.primary[600] }]}
            >
              +{POINTS_PER_ACTION}
            </Text>
          </View>
        ))}

        <View style={[styles.note, { backgroundColor: theme.surface }]}>
          <Text style={styles.noteIcon}>⚖️</Text>
          <Text style={[styles.noteText, { color: theme.textAlt }]}>
            Some actions have a daily limit so the leaderboard stays about
            showing up properly, not posting the most.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

function ordinalSuffix(n: number) {
  const suffixes: Record<number, string> = { 1: 'st', 2: 'nd', 3: 'rd' }
  const lastTwo = n % 100
  if (lastTwo >= 11 && lastTwo <= 13) return 'th'
  return suffixes[n % 10] ?? 'th'
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 40 },
  pointsCard: {
    borderRadius: 20,
    padding: 18,
    marginBottom: 24,
    overflow: 'hidden',
  },
  pointsGlow: {
    position: 'absolute',
    right: -30,
    top: -30,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  pointsLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 11,
    letterSpacing: 0.8,
  },
  pointsValue: {
    color: '#FFFFFF',
    fontSize: 44,
    fontWeight: '800',
    marginTop: 2,
  },
  pointsMeta: { color: 'rgba(255,255,255,0.85)', fontSize: 13, marginTop: 2 },
  sectionLabel: {
    fontSize: 12,
    letterSpacing: 0.6,
    marginTop: 8,
    marginBottom: 10,
  },
  thingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 18,
    padding: 14,
    marginBottom: 10,
  },
  thingText: { flex: 1, gap: 3 },
  thingTitle: { fontSize: 16, fontWeight: '600' },
  thingDesc: { fontSize: 13, lineHeight: 18 },
  iconTile: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconEmoji: { fontSize: 20 },
  ruleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 8,
  },
  ruleText: { flex: 1, gap: 2 },
  ruleTitle: { fontSize: 15, fontWeight: '500' },
  ruleLimit: { fontSize: 12 },
  rulePoints: { fontSize: 16, fontWeight: '700' },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: 16,
    padding: 16,
    marginTop: 14,
  },
  noteIcon: { fontSize: 16 },
  noteText: { flex: 1, fontSize: 13, lineHeight: 19 },
})
