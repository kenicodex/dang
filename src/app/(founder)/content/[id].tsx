import { SafeAreaView } from 'react-native-safe-area-context'
import {} from 'react-native'
import { Text } from '@/components/ui/Text'
import { useLocalSearchParams } from 'expo-router'
import { BackHeader } from '@/components/ui/BackButton'

export default function FounderPostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <BackHeader title="Founder post" />
      <Text style={{ padding: 20 }}>Founder Post: {id}</Text>
    </SafeAreaView>
  )
}
