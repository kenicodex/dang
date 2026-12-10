import { ReactNode } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { router } from 'expo-router'

import { Icon } from './Icon'
import { Text } from './Text'
import { colors } from '@/theme/colors'

interface BackButtonProps {
  /** Overrides the default: go back in the stack, or fall back to the home tab when there is no history. */
  onPress?: () => void
}

export function goBack() {
  if (router.canGoBack()) router.back()
  else router.replace('/(tabs)/home')
}

export function BackButton({ onPress }: BackButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Go back"
      style={styles.button}
      onPress={onPress ?? goBack}
      hitSlop={8}
    >
      <Icon name="chevron.left" size={18} tintColor={colors.light.text} />
    </Pressable>
  )
}

interface BackHeaderProps {
  title?: string
  onBack?: () => void
  right?: ReactNode
}

/** Top bar for inner screens: back button on the left, optional centered title, optional right slot. */
export function BackHeader({ title, onBack, right }: BackHeaderProps) {
  return (
    <View style={styles.row}>
      <BackButton onPress={onBack} />
      {title ? (
        <Text variant="h3" style={styles.title} numberOfLines={1}>
          {title}
        </Text>
      ) : (
        <View style={styles.titleSpacer} />
      )}
      <View style={styles.side}>{right}</View>
    </View>
  )
}

const styles = StyleSheet.create({
  button: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.light.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 8,
  },
  title: {
    flex: 1,
    textAlign: 'center',
    fontSize: 18,
    marginHorizontal: 8,
  },
  titleSpacer: {
    flex: 1,
  },
  side: {
    width: 40,
    alignItems: 'flex-end',
  },
})
