import { useLocalSearchParams } from 'expo-router'
import { useFollowers } from '@/api/hooks/users.hooks'
import { MemberListScreen } from '@/components/members/MemberListScreen'

export default function ProfileFollowersScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { data: followers = [] } = useFollowers(id ?? '')
  return (
    <MemberListScreen
      title="Followers"
      members={followers}
      emptyMessage="No followers yet."
    />
  )
}
