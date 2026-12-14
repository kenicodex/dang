import { useTheme } from '@/hooks/use-theme'
import { ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { SafeAreaView } from 'react-native-safe-area-context'

import { colors } from '@/theme/colors'

interface FlowScreenProps {
  children: ReactNode
  /** Set to false for a flat background. @default true */
  gradient?: boolean
}

export function FlowScreen({ children, gradient = true }: FlowScreenProps) {
  const theme = useTheme()
  if (!gradient) {
    return (
      <SafeAreaView style={[styles.fill, { backgroundColor: theme.bg }]}>
        {children}
      </SafeAreaView>
    )
  }
  return (
    // Ends at the surface colour, not the background, so the bottom is not pure black in dark mode.
    <LinearGradient
      colors={[theme.brandSoft, theme.surface]}
      style={styles.fill}
    >
      <SafeAreaView style={styles.fill}>{children}</SafeAreaView>
    </LinearGradient>
  )
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
})
