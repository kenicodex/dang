import { useTheme } from '@/hooks/use-theme'
import React from 'react'
import { View, StyleSheet } from 'react-native'
import { Text } from './Text'
import { Button } from './Button'
import { Icon } from './Icon'

import { colors } from '@/theme/colors'

type IconName = React.ComponentProps<typeof Icon>['name']

interface ActionProps {
  label: string
  onPress: () => void
}

interface NotFoundStateProps {
  /** Shown as the page heading, e.g. "Space not found". */
  title: string
  /** One sentence explaining why it's missing, in plain language. */
  description?: string
  /** SF Symbol name; defaults to a magnifying glass. */
  icon?: IconName
  primaryAction?: ActionProps
  secondaryAction?: ActionProps
}

/**
 * Full-page "this item doesn't exist or you can't see it" state. Use it when a
 * lookup succeeded and returned nothing. For a failed request, use ContentState's error view.
 */
export function NotFoundState({
  title,
  description,
  icon = 'magnifyingglass',
  primaryAction,
  secondaryAction,
}: NotFoundStateProps) {
  const theme = useTheme()
  return (
    <View style={styles.container} accessibilityRole="summary">
      <View style={styles.iconWrap}>
        <Icon name={icon} size={36} tintColor={colors.light.primary[500]} />
      </View>
      <Text variant="h2" style={styles.centered}>
        {title}
      </Text>
      {description && (
        <Text
          variant="body"
          style={[
            styles.centered,
            [styles.description, { color: theme.textMuted }],
          ]}
        >
          {description}
        </Text>
      )}
      {primaryAction && (
        <View style={styles.action}>
          <Button title={primaryAction.label} onPress={primaryAction.onPress} />
        </View>
      )}
      {secondaryAction && (
        <View style={styles.action}>
          <Button
            title={secondaryAction.label}
            variant="secondary"
            onPress={secondaryAction.onPress}
          />
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.light.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  centered: {
    textAlign: 'center',
  },
  description: {
    marginTop: 8,
    marginBottom: 24,
  },
  action: {
    minWidth: 200,
    marginTop: 12,
  },
})
