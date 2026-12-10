import { SafeAreaView } from 'react-native-safe-area-context'
import { Text } from 'react-native'
import { BackHeader } from '@/components/ui/BackButton'

export default function NotificationPrefsScreen() {
  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <BackHeader title="Notification Preferences" />
      <Text style={{ padding: 20 }}>
        Notification preferences will appear here.
      </Text>
    </SafeAreaView>
  )
}
