import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { QueryClientProvider } from '@tanstack/react-query'
import { useEffect } from 'react'
import { Appearance, useColorScheme, type ColorSchemeName } from 'react-native'
import { StatusBar } from 'expo-status-bar'

import { AnimatedSplashOverlay } from '@/components/animated-icon'
import { ToastHost } from '@/components/ui/Toast'
import { queryClient } from '@/api/queryClient'
import { restoreSession } from '@/api/hooks/auth.hooks'
import { AppSideDrawer } from '@/components/home/AppSideDrawer'
import { AppUpdatePrompt } from '@/components/home/AppUpdatePrompt'
import { DismissKeyboardView } from '@/components/ui/DismissKeyboardView'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { reportError } from '@/lib/errorReporting'
import { useAppearanceStore } from '@/store/useAppearanceStore'
import { useResolvedScheme } from '@/hooks/use-theme'
import { themes } from '@/theme/themes'

SplashScreen.preventAutoHideAsync()

function RootLayout() {
  const preference = useAppearanceStore((s) => s.preference)
  const hydrateAppearance = useAppearanceStore((s) => s.hydrate)
  const resolved = useResolvedScheme()
  useEffect(() => {
    restoreSession().catch((error) =>
      reportError(error, { source: 'restoreSession' }),
    )
    hydrateAppearance()
  }, [hydrateAppearance])
  // Setting the app-wide scheme makes React Navigation and useColorScheme follow the choice.
  useEffect(() => {
    // null hands control back to the device setting (React Native's documented reset).
    Appearance.setColorScheme(
      (preference === 'system' ? null : preference) as ColorSchemeName,
    )
  }, [preference])
  // Screens with no explicit background fall back to the navigation theme, so it uses the same tokens.
  const tokens = themes[resolved]
  const navigationTheme =
    resolved === 'dark'
      ? {
          ...DarkTheme,
          colors: {
            ...DarkTheme.colors,
            background: tokens.bg,
            card: tokens.surface,
            border: tokens.border,
          },
        }
      : {
          ...DefaultTheme,
          colors: {
            ...DefaultTheme.colors,
            background: tokens.bg,
            card: tokens.surface,
            border: tokens.border,
          },
        }
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={navigationTheme}>
        <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
        <AnimatedSplashOverlay />
        <ErrorBoundary variant="silent">
          <ToastHost />
        </ErrorBoundary>
        <ErrorBoundary variant="silent">
          <AppSideDrawer />
        </ErrorBoundary>
        <ErrorBoundary variant="silent">
          <AppUpdatePrompt />
        </ErrorBoundary>
        <ErrorBoundary variant="full">
          <DismissKeyboardView>
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="index" />
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="(onboarding)" />
              <Stack.Screen name="(auth)" />
              <Stack.Screen name="(account)" />
              <Stack.Screen name="(chat)" />
              <Stack.Screen name="(circles)" />
              <Stack.Screen name="(community)" />
              <Stack.Screen name="(events)" />
              <Stack.Screen name="(founder)" />
              <Stack.Screen name="(learning)" />
              <Stack.Screen name="(lifestyle)" />
            </Stack>
          </DismissKeyboardView>
        </ErrorBoundary>
      </ThemeProvider>
    </QueryClientProvider>
  )
}

export default RootLayout
