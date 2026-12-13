import React from 'react'

import { useTheme } from '@/hooks/use-theme'
import {
  View,
  StyleSheet,
  ViewStyle,
  StyleProp,
  DimensionValue,
} from 'react-native'

interface SkeletonProps {
  width?: DimensionValue
  height?: number
  borderRadius?: number
  style?: StyleProp<ViewStyle>
}

export function Skeleton({
  width = '100%',
  height = 16,
  borderRadius = 8,
  style,
}: SkeletonProps) {
  const theme = useTheme()
  return (
    <View
      style={[
        styles.skeleton,
        { width, height, borderRadius, backgroundColor: theme.skeleton },
        style,
      ]}
    />
  )
}

export function SkeletonCard() {
  const theme = useTheme()
  return (
    <View style={[styles.card, { backgroundColor: theme.surface }]}>
      <View style={styles.row}>
        <Skeleton width={44} height={44} borderRadius={22} />
        <View style={styles.textBlock}>
          <Skeleton width="60%" height={14} />
          <View style={{ height: 6 }} />
          <Skeleton width="40%" height={12} />
        </View>
      </View>
      <View style={{ height: 16 }} />
      <Skeleton width="100%" height={14} />
      <View style={{ height: 6 }} />
      <Skeleton width="85%" height={14} />
      <View style={{ height: 6 }} />
      <Skeleton width="70%" height={14} />
    </View>
  )
}

const styles = StyleSheet.create({
  skeleton: {
    overflow: 'hidden',
  },
  card: {
    borderRadius: 16,
    padding: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  textBlock: {
    flex: 1,
    gap: 6,
  },
})
