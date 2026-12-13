import { Redirect, Stack } from 'expo-router'

import { SessionLoadingScreen } from '@/components/auth/SessionLoadingScreen'
import { useAuthStore } from '@/store/useAuthStore'

export default function OnboardingLayout() {
  const isLoading = useAuthStore((s) => s.isLoading)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const onboardingCompleted = useAuthStore(
    (s) => s.user?.onboardingCompleted ?? false,
  )

  if (isLoading) return <SessionLoadingScreen />

  // The landing page is for signed-out visitors. Members who have finished onboarding go to the home tabs.
  if (isAuthenticated && onboardingCompleted)
    return <Redirect href="/(tabs)/home" />

  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="handle" />
      <Stack.Screen name="photo" />
      <Stack.Screen name="location" />
      <Stack.Screen name="field" />
      <Stack.Screen name="business" />
      <Stack.Screen name="plan" />
      <Stack.Screen name="welcome" />
    </Stack>
  )
}
