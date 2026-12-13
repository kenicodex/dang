import { ActivityIndicator, StyleSheet, View } from 'react-native'

import { useTheme } from '@/hooks/use-theme'

/** Shown while the saved session is checked on launch, before the app decides where to send the user. */
export function SessionLoadingScreen() {
  const theme = useTheme()
  return (
    <View
      style={[styles.container, { backgroundColor: theme.bg }]}
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
    >
      <ActivityIndicator size="large" color={theme.brand} />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
