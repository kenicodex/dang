import { useTheme } from '@/hooks/use-theme'
import React from 'react'
import { View, StyleSheet } from 'react-native'
import { Text } from './Text'
import { Button } from './Button'
import { Icon } from './Icon'
import { colors } from '@/theme/colors'

interface EmptyStateProps {
  title: string
  description?: string
  /** Custom artwork. Defaults to a tray icon in a tinted circle. */
  icon?: React.ReactNode
  actionLabel?: string
  onAction?: () => void
  /** Tighter spacing for use inside cards, sheets and short lists. */
  compact?: boolean
}

/**
 * Empty state shown only after a successful load with nothing to display.
 * Pair it with ContentState or a loading state so it never appears while data is still loading.
 */
export function EmptyState({
  title,
  description,
  icon,
  actionLabel,
  onAction,
  compact = false,
}: EmptyStateProps) {
  const theme = useTheme()
  return (
    <View
      style={[styles.container, compact && styles.containerCompact]}
      accessibilityRole="text"
    >
      <View style={[styles.iconWrap, compact && styles.iconWrapCompact]}>
        {icon ?? (
          <Icon
            name="tray"
            size={compact ? 22 : 30}
            tintColor={colors.light.primary[500]}
          />
        )}
      </View>
      <Text
        variant={compact ? 'body' : 'h3'}
        style={[styles.title, compact && styles.titleCompact]}
      >
        {title}
      </Text>
      {description && (
        <Text
          variant="caption"
          style={[styles.description, { color: theme.textMuted }]}
        >
          {description}
        </Text>
      )}
      {actionLabel && onAction && (
        <View style={styles.actionWrap}>
          <Button title={actionLabel} onPress={onAction} />
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 40,
    paddingHorizontal: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  containerCompact: {
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.light.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  iconWrapCompact: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginBottom: 10,
  },
  title: {
    textAlign: 'center',
    marginBottom: 6,
  },
  titleCompact: {
    fontWeight: '600',
  },
  description: {
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 20,
    marginBottom: 20,
  },
  actionWrap: {
    minWidth: 200,
    marginTop: 4,
  },
})
