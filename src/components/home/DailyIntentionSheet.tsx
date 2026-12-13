import { useState } from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native'

import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Text } from '@/components/ui/Text'
import { colors } from '@/theme/colors'

export const INTENTIONS = [
  { key: 'growth', emoji: '🌱', title: 'Growth', subtitle: 'Level up' },
  { key: 'career', emoji: '💼', title: 'Career', subtitle: 'Opportunities' },
  {
    key: 'me_time',
    emoji: '❤️',
    title: 'Me Time',
    subtitle: 'Rest & recharge',
  },
  { key: 'money', emoji: '💰', title: 'Money', subtitle: 'Build wealth' },
  { key: 'wellness', emoji: '🧘🏾‍♀️', title: 'Wellness', subtitle: 'Mind & body' },
  {
    key: 'connection',
    emoji: '👯',
    title: 'Connection',
    subtitle: 'Find your people',
  },
  {
    key: 'inspiration',
    emoji: '✨',
    title: 'Inspiration',
    subtitle: 'Create & dream',
  },
]

interface DailyIntentionSheetProps {
  visible: boolean
  /** Called with the chosen intentions, or an empty list for "Not today". */
  onDone: (choices: string[]) => void
}

export function DailyIntentionSheet({
  visible,
  onDone,
}: DailyIntentionSheetProps) {
  const [selected, setSelected] = useState<string[]>([])

  const toggle = (key: string) =>
    setSelected((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    )

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={() => onDone([])}
    >
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <Pressable
            style={styles.close}
            onPress={() => onDone([])}
            accessibilityRole="button"
            accessibilityLabel="Close"
          >
            <Icon name="xmark" size={14} tintColor={colors.light.text} />
          </Pressable>
          <ScrollView contentContainerStyle={styles.body}>
            <Text style={styles.kicker}>DAILY INTENTION</Text>
            <Text style={styles.title}>What do you need today?</Text>
            <Text style={styles.subtitle}>
              Choose everything that feels right — there are no wrong answers.
            </Text>

            <View style={styles.grid}>
              {INTENTIONS.map((item) => {
                const isOn = selected.includes(item.key)
                return (
                  <Pressable
                    key={item.key}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: isOn }}
                    onPress={() => toggle(item.key)}
                    style={[styles.tile, isOn && styles.tileOn]}
                  >
                    {isOn && (
                      <View style={styles.check}>
                        <Icon
                          name="checkmark"
                          size={10}
                          tintColor={colors.light.neutral.white}
                          weight="bold"
                        />
                      </View>
                    )}
                    <Text style={styles.tileEmoji}>{item.emoji}</Text>
                    <Text
                      style={[styles.tileTitle, isOn && styles.tileTitleOn]}
                    >
                      {item.title}
                    </Text>
                    <Text style={styles.tileSub}>{item.subtitle}</Text>
                  </Pressable>
                )
              })}
            </View>

            <Button
              title="Set My Intention"
              disabled={selected.length === 0}
              onPress={() => onDone(selected)}
              style={styles.cta}
            />
            <Pressable onPress={() => onDone([])} hitSlop={8}>
              <Text style={styles.notToday}>Not today</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '92%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: colors.light.bgAlt,
    paddingTop: 16,
  },
  close: {
    marginLeft: 20,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.light.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingHorizontal: 20,
    paddingBottom: 28,
    gap: 6,
  },
  kicker: {
    marginTop: 12,
    fontSize: 11,
    letterSpacing: 1,
    color: colors.light.primary[500],
    fontWeight: '700',
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.light.text,
  },
  subtitle: {
    color: colors.light.textMuted,
    marginBottom: 14,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  tile: {
    width: '48%',
    padding: 16,
    borderRadius: 18,
    backgroundColor: colors.light.neutral.white,
    borderWidth: 1.5,
    borderColor: colors.light.border,
    gap: 4,
  },
  tileOn: {
    borderColor: colors.light.primary[500],
    backgroundColor: colors.light.primary[50],
  },
  check: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.light.primary[500],
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileEmoji: {
    fontSize: 22,
    marginBottom: 6,
  },
  tileTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.light.text,
  },
  tileTitleOn: {
    color: colors.light.primary[500],
  },
  tileSub: {
    fontSize: 12,
    color: colors.light.textMuted,
  },
  cta: {
    marginTop: 18,
  },
  notToday: {
    textAlign: 'center',
    color: colors.light.textMuted,
    marginTop: 12,
  },
})
