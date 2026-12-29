import { ScrollView, StyleSheet } from 'react-native'
import { PressableScale } from './PressableScale'
import { useTheme } from '@/hooks/use-theme'

import { Text } from './Text'
import { colors } from '@/theme/colors'

export interface FilterChip<T extends string> {
  value: T
  label: string
}

interface FilterChipsProps<T extends string> {
  chips: FilterChip<T>[]
  value: T
  onChange: (value: T) => void
}

export function FilterChips<T extends string>({
  chips,
  value,
  onChange,
}: FilterChipsProps<T>) {
  const theme = useTheme()
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
    >
      {chips.map((chip) => {
        const active = chip.value === value
        return (
          <PressableScale
            key={chip.value}
            style={[
              styles.chip,
              { backgroundColor: theme.surface },
              active && styles.chipActive,
            ]}
            onPress={() => onChange(chip.value)}
          >
            <Text
              style={[
                [styles.label, { color: theme.textAlt }],
                active && styles.labelActive,
              ]}
            >
              {chip.label}
            </Text>
          </PressableScale>
        )
      })}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 0,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    marginRight: 8,
  },
  chipActive: {
    backgroundColor: colors.light.primary[500],
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
  labelActive: {
    color: colors.light.neutral.white,
  },
})
