import { SafeAreaView } from 'react-native-safe-area-context'
import { Text } from 'react-native'
import { BackHeader } from '@/components/ui/BackButton'

export default function ReplaysScreen() {
  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <BackHeader title="Session Replays" />
      <Text style={{ padding: 20 }}>Session replays will appear here.</Text>
    </SafeAreaView>
  )
}
