import { Redirect } from 'expo-router';

import { SessionLoadingScreen } from '@/components/auth/SessionLoadingScreen';
import { useAuthStore } from '@/store/useAuthStore';

export default function RootIndex() {
  const isLoading = useAuthStore(s => s.isLoading);
  const isAuthenticated = useAuthStore(s => s.isAuthenticated);
  const user = useAuthStore(s => s.user);

  // Hold on the loading screen until the saved session is checked, so routing uses the real auth state.
  if (isLoading) return <SessionLoadingScreen />;
  if (!isAuthenticated) return <Redirect href="/(onboarding)" />;
  // Only send to onboarding when the profile says it is unfinished; a failed profile load keeps the user in the app.
  return <Redirect href={!user ? '/(onboarding)' : '/(tabs)/home'} />;
}
