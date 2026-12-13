import { SafeAreaView } from 'react-native-safe-area-context'
import {} from 'react-native'
import { Text } from '@/components/ui/Text'
import { BackHeader } from '@/components/ui/BackButton'

export default function ReplaysScreen() {
  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <BackHeader title="Session Replays" />
      <Text style={{ padding: 20 }}>Session replays will appear here.</Text>
    </SafeAreaView>
  )
}
