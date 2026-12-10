import { SafeAreaView } from 'react-native-safe-area-context'
import { Text } from 'react-native'
import { BackHeader } from '@/components/ui/BackButton'

export default function CoursesScreen() {
  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <BackHeader title="Courses" />
      <Text style={{ padding: 20 }}>Courses will appear here.</Text>
    </SafeAreaView>
  )
}
