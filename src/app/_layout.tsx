import { logAppearance } from '@/lib/appearanceLog'
import { NotificationPopup } from '@/components/notifications/NotificationPopup'
import { useRealtimeSync } from '@/realtime/sync'
// Registers the background push handlers before the app runs (see docs/push-setup.md).
import '@/lib/push/backgroundHandler'
import { usePushNotifications } from '@/lib/push/usePushNotifications'
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { QueryClientProvider } from '@tanstack/react-query'
import { PaystackProvider } from 'react-native-paystack-webview'
import { useEffect } from 'react'
import { Appearance, Platform } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { useFonts } from 'expo-font'
import { GestureHandlerRootView } from 'react-native-gesture-handler'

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

// Bold and large text use Plus Jakarta Sans; regular text uses Satoshi (see src/theme/fonts.ts).
const APP_FONTS = {
  'Satoshi-Regular': require('../../assets/fonts/satoshi/Satoshi-Regular.otf'),
  'Satoshi-Medium': require('../../assets/fonts/satoshi/Satoshi-Medium.otf'),
  'PlusJakartaSans-Regular': require('../../assets/fonts/Plus_Jakarta_Sans/static/PlusJakartaSans-Regular.ttf'),
  'PlusJakartaSans-Medium': require('../../assets/fonts/Plus_Jakarta_Sans/static/PlusJakartaSans-Medium.ttf'),
  'PlusJakartaSans-SemiBold': require('../../assets/fonts/Plus_Jakarta_Sans/static/PlusJakartaSans-SemiBold.ttf'),
  'PlusJakartaSans-Bold': require('../../assets/fonts/Plus_Jakarta_Sans/static/PlusJakartaSans-Bold.ttf'),
  'PlusJakartaSans-ExtraBold': require('../../assets/fonts/Plus_Jakarta_Sans/static/PlusJakartaSans-ExtraBold.ttf'),
}

// Runs inside the query provider so realtime events can refresh cached data.
function RealtimeSync() {
  useRealtimeSync()
  usePushNotifications()
  return null
}

function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(APP_FONTS)
  const hydrateAppearance = useAppearanceStore((s) => s.hydrate)
  const preference = useAppearanceStore((s) => s.preference)
  const resolved = useResolvedScheme()
  useEffect(() => {
    restoreSession().catch((error) =>
      reportError(error, { source: 'restoreSession' }),
    )
    hydrateAppearance()
  }, [hydrateAppearance])
  // Light and Dark set the app-wide scheme so React Navigation and useColorScheme follow the choice.
  // Always pass a concrete scheme: passing null crashes the Android bridge.
  useEffect(() => {
    // "Match device" clears any earlier Light/Dark override ('unspecified' follows the system),
    // so the app tracks the device theme live without a reload.
    logAppearance('applying preference', {
      preference,
      resolved,
      deviceScheme: Appearance.getColorScheme(),
    })
    // On Android, changing the night mode makes AppCompat recreate the activity, which looks like a
    // reload. The app already draws its own colors from the chosen scheme, so Android skips the override.
    if (Platform.OS === 'android') {
      logAppearance(
        'skipped native override on Android to avoid activity recreation',
      )
      return
    }
    Appearance.setColorScheme(
      preference === 'system' ? 'unspecified' : resolved,
    )
  }, [preference, resolved])
  // Logs every device theme change while the app is open.
  useEffect(() => {
    logAppearance('listening for device theme changes', {
      deviceScheme: Appearance.getColorScheme(),
    })
    const subscription = Appearance.addChangeListener(({ colorScheme }) => {
      logAppearance('device theme changed', {
        deviceScheme: colorScheme,
        preference: useAppearanceStore.getState().preference,
      })
    })
    return () => {
      logAppearance('stopped listening for device theme changes')
      subscription.remove()
    }
  }, [])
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
  // Wait for the fonts so no text renders in the fallback system font first.
  if (!fontsLoaded && !fontError) return null

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <RealtimeSync />
        <PaystackProvider
          publicKey={process.env.EXPO_PUBLIC_PAYSTACK_PUBLIC_KEY ?? ''}
        >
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
            <ErrorBoundary variant="silent">
              <NotificationPopup />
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
                  <Stack.Screen name="image-viewer" />
                  <Stack.Screen
                    name="incoming-call"
                    options={{
                      presentation: 'fullScreenModal',
                      animation: 'fade',
                    }}
                  />
                  <Stack.Screen
                    name="incoming-live"
                    options={{
                      presentation: 'fullScreenModal',
                      animation: 'fade',
                    }}
                  />
                </Stack>
              </DismissKeyboardView>
            </ErrorBoundary>
          </ThemeProvider>
        </PaystackProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  )
}

export default RootLayout
