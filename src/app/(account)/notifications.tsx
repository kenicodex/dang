import { SafeAreaView } from 'react-native-safe-area-context'
import {} from 'react-native'
import { Text } from '@/components/ui/Text'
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
