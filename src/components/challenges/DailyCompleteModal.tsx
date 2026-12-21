import { Pressable, StyleSheet, View } from 'react-native'
import { router } from 'expo-router'

import { Icon } from '@/components/ui/Icon'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'
import { colors } from '@/theme/colors'
import { AppModal } from '@/components/ui/AppModal'

interface DailyCompleteModalProps {
  visible: boolean
  onClose: () => void
  taskPoints: number
  bonusPoints: number
  totalPoints: number | null
  monthRank: number | null
}

/** Shown once per day after all three daily tasks are done. */
export function DailyCompleteModal({
  visible,
  onClose,
  taskPoints,
  bonusPoints,
  totalPoints,
  monthRank,
}: DailyCompleteModalProps) {
  const theme = useTheme()
  return (
    <AppModal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { backgroundColor: theme.bg }]}>
          <Pressable
            style={styles.close}
            onPress={onClose}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Close"
          >
            <Icon name="xmark" size={14} tintColor={theme.text} />
          </Pressable>

          <View style={styles.badge}>
            <Text style={styles.badgeEmoji}>🎯</Text>
          </View>
          <Text style={[styles.title, { color: theme.text }]}>
            All 3 done today
          </Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            You&rsquo;re officially in. Keep the streak going tomorrow.
          </Text>

          <View style={[styles.card, { backgroundColor: theme.surface }]}>
            <Row
              label="Challenge points"
              value={`+${taskPoints}`}
              theme={theme}
            />
            <Row
              label="All-3 bonus"
              value={`+${bonusPoints}`}
              valueColor={theme.success}
              theme={theme}
            />
            <Row
              label="Your total"
              value={totalPoints !== null ? totalPoints.toLocaleString() : '—'}
              valueColor={colors.light.primary[600]}
              theme={theme}
              last
            />
          </View>

          {monthRank !== null ? (
            <View style={styles.rankNote}>
              <Text style={styles.rankText}>
                📈 You&apos;re {ordinal(monthRank)} this month
              </Text>
            </View>
          ) : null}

          <Pressable
            style={[
              styles.button,
              { backgroundColor: colors.light.primary[600] },
            ]}
            onPress={onClose}
            accessibilityRole="button"
          >
            <Text style={styles.buttonText}>Nice</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              onClose()
              router.push('/(account)/points-info')
            }}
            style={styles.link}
          >
            <Text style={[styles.linkText, { color: theme.textMuted }]}>
              How points work
            </Text>
          </Pressable>
        </View>
      </View>
    </AppModal>
  )
}

function Row({
  label,
  value,
  valueColor,
  theme,
  last,
}: {
  label: string
  value: string
  valueColor?: string
  theme: ReturnType<typeof useTheme>
  last?: boolean
}) {
  return (
    <View
      style={[
        styles.row,
        !last && { borderBottomWidth: 1, borderBottomColor: theme.border },
      ]}
    >
      <Text style={[styles.rowLabel, { color: theme.text }]}>{label}</Text>
      <Text style={[styles.rowValue, { color: valueColor ?? theme.text }]}>
        {value}
      </Text>
    </View>
  )
}

function ordinal(n: number): string {
  const tens = n % 100
  if (tens >= 11 && tens <= 13) return `${n}th`
  switch (n % 10) {
    case 1:
      return `${n}st`
    case 2:
      return `${n}nd`
    case 3:
      return `${n}rd`
    default:
      return `${n}th`
  }
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  sheet: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 36,
    alignItems: 'stretch',
  },
  close: {
    position: 'absolute',
    top: 16,
    left: 16,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  badge: {
    alignSelf: 'center',
    width: 92,
    height: 92,
    borderRadius: 46,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.light.primary[700],
    marginBottom: 18,
  },
  badgeEmoji: { fontSize: 40 },
  title: {
    fontSize: 26,
    fontWeight: '500',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    marginBottom: 22,
  },
  card: { borderRadius: 18, paddingHorizontal: 16 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  rowLabel: { fontSize: 15 },
  rowValue: { fontSize: 15, fontWeight: '600' },
  rankNote: {
    marginTop: 16,
    borderRadius: 16,
    padding: 14,
    backgroundColor: '#FDF4E3',
  },
  rankText: { color: '#A8741A', fontSize: 14 },
  button: {
    marginTop: 28,
    borderRadius: 999,
    paddingVertical: 16,
    alignItems: 'center',
  },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  link: { alignSelf: 'center', marginTop: 14, padding: 6 },
  linkText: { fontSize: 13 },
})
