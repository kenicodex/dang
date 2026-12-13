import { LoadingState } from '@/components/ui/ContentState'
import { useLocalSearchParams } from 'expo-router'
import { useFollowing } from '@/api/hooks/users.hooks'
import { MemberListScreen } from '@/components/members/MemberListScreen'

export default function ProfileFollowingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { data: following = [], isLoading } = useFollowing(id ?? '')
  return (
    <MemberListScreen
      title="Following"
      members={following}
      loading={isLoading}
      showLocation
      emptyMessage="Not following anyone yet."
    />
  )
}
