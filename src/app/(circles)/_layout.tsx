import { Stack } from 'expo-router'

export default function CirclesLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="[id]" />
      <Stack.Screen name="[id]/members" />
      <Stack.Screen name="[id]/invite" />
      <Stack.Screen name="[id]/pending" />
      <Stack.Screen name="[id]/moderators" />
      <Stack.Screen name="[id]/live/new" />
      <Stack.Screen
        name="[id]/live/[eventId]"
        options={{ gestureEnabled: false }}
      />
    </Stack>
  )
}
