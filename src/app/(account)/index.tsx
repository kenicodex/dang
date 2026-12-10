import { SafeAreaView } from 'react-native-safe-area-context'
import { Text } from 'react-native'
import { BackHeader } from '@/components/ui/BackButton'

export default function AccountScreen() {
  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <BackHeader title="Account" />
      <Text style={{ padding: 20 }}>Account</Text>
    </SafeAreaView>
  )
}
