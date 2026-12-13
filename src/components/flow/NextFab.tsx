import { ActivityIndicator, Pressable, StyleSheet } from 'react-native'
import { Icon } from '@/components/ui/Icon'

import { useTheme } from '@/hooks/use-theme'

interface NextFabProps {
  onPress: () => void
  disabled?: boolean
  loading?: boolean
}

export function NextFab({ onPress, disabled, loading }: NextFabProps) {
  const theme = useTheme()
  // The button is the inverse of the text colour, so it reads in both themes.
  const inverse = theme.textInverse
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        styles.fab,
        { backgroundColor: theme.text },
        (disabled || loading) && { backgroundColor: theme.skeletonStrong },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={inverse} />
      ) : (
        <Icon
          name="chevron.right"
          size={20}
          tintColor={inverse}
          weight="semibold"
        />
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
