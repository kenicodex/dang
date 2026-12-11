import { ActivityIndicator, StyleSheet, View } from 'react-native'

import { colors } from '@/theme/colors'

/** Shown while the saved session is checked on launch, before the app decides where to send the user. */
export function SessionLoadingScreen() {
  return (
    <View
      style={styles.container}
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
    >
      <ActivityIndicator size="large" color={colors.light.primary[500]} />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.light.neutral.background,
  },
})
