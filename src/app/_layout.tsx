import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { QueryClientProvider } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useColorScheme } from 'react-native'

import { AnimatedSplashOverlay } from '@/components/animated-icon'
import { ToastHost } from '@/components/ui/Toast'
import { queryClient } from '@/api/queryClient'
import { restoreSession } from '@/api/hooks/auth.hooks'
import { AppSideDrawer } from '@/components/home/AppSideDrawer'
import { AppUpdatePrompt } from '@/components/home/AppUpdatePrompt'
import { DismissKeyboardView } from '@/components/ui/DismissKeyboardView'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { initErrorReporting, reportError } from '@/lib/errorReporting'
import * as Sentry from '@sentry/react-native'

initErrorReporting()

SplashScreen.preventAutoHideAsync()

function RootLayout() {
  const colorScheme = useColorScheme()
  useEffect(() => {
    restoreSession().catch((error) =>
      reportError(error, { source: 'restoreSession' }),
    )
  }, [])
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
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

// Sentry.wrap needs the native module. Fall back to the plain layout if it can't load,
// so the app still starts on binaries built before Sentry was added.
function safeWrap(component: typeof RootLayout) {
  try {
    return Sentry.wrap(component)
  } catch {
    return component
  }
}

export default safeWrap(RootLayout)
