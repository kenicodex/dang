import { SafeAreaView } from 'react-native-safe-area-context'
import {} from 'react-native'
import { Text } from '@/components/ui/Text'
import { BackHeader } from '@/components/ui/BackButton'

export default function LiveSessionsScreen() {
  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <BackHeader title="Live Sessions" />
      <Text style={{ padding: 20 }}>Live sessions will appear here.</Text>
    </SafeAreaView>
  )
}
