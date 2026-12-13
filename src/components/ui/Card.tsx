import React from 'react'
import { View, ViewProps, StyleSheet } from 'react-native'

import { useTheme } from '@/hooks/use-theme'
import { shadows } from '@/theme/shadows'

interface CardProps extends ViewProps {
  padded?: boolean
}

export function Card({ padded = true, style, children, ...props }: CardProps) {
  const theme = useTheme()
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.surface },
        padded && styles.padded,
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    ...shadows.sm,
  },
  padded: {
    padding: 16,
  },
})
