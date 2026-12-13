import React from 'react'
import { View, StyleSheet } from 'react-native'
import { Text } from '@/components/ui/Text'

import { colors } from '@/theme/colors'

type Tone = 'default' | 'success' | 'warning' | 'danger' | 'info'

interface BadgeProps {
  label: string
  tone?: Tone
  icon?: React.ReactNode
}

export function Badge({ label, tone = 'default', icon }: BadgeProps) {
  return (
    <View style={[styles.base, styles[`tone_${tone}`]]}>
      {icon}
      <Text style={[styles.text, styles[`text_${tone}`]]}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  base: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tone_default: {},
  tone_success: {},
  tone_warning: {},
  tone_danger: {},
  tone_info: {},
  text: {
    fontSize: 12,
    fontWeight: '600',
  },
  text_default: {},
  text_success: {},
  text_warning: {},
  text_danger: {},
  text_info: {},
})
