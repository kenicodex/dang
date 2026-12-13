import { useTheme } from '@/hooks/use-theme'
import React from 'react'
import { View, Pressable, StyleSheet } from 'react-native'
import { Text } from '@/components/ui/Text'
import { colors } from '@/theme/colors'

type RSVPStatus = 'yes' | 'no' | 'maybe' | 'unanswered'

interface RSVPButtonProps {
  status: RSVPStatus
  onChange?: (status: RSVPStatus) => void
}

export function RSVPButton({ status, onChange }: RSVPButtonProps) {
  const theme = useTheme()
  const options: { key: RSVPStatus; label: string }[] = [
    { key: 'yes', label: '✓ Going' },
    { key: 'maybe', label: '? Maybe' },
    { key: 'no', label: "✗ Can't" },
  ]
  return (
    <View style={[styles.row, { backgroundColor: theme.surfaceAlt }]}>
      {options.map((opt) => (
        <Pressable
          key={opt.key}
          style={[
            styles.opt,
            status === opt.key && [
              styles.optActive,
              { backgroundColor: theme.surface },
            ],
          ]}
          onPress={() => onChange?.(opt.key)}
        >
          <Text
            variant="caption"
            style={
              status === opt.key
                ? styles.optActiveText
                : [styles.optText, { color: theme.textMuted }]
            }
          >
            {opt.label}
          </Text>
        </Pressable>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 3,
    gap: 2,
  },
  opt: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 8,
    alignItems: 'center',
  },
  optActive: {
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  optText: {},
  optActiveText: {
    color: colors.light.primary[500],
    fontWeight: '700',
  },
})
