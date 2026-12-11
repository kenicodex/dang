import { useLocalSearchParams } from 'expo-router'
import { useFollowing } from '@/api/hooks/users.hooks'
import { MemberListScreen } from '@/components/members/MemberListScreen'

export default function ProfileFollowingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { data: following = [] } = useFollowing(id ?? '')
  return (
    <MemberListScreen
      title="Following"
      members={following}
      showLocation
      emptyMessage="Not following anyone yet."
    />
  )
}
