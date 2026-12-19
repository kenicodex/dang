import { MemberListScreen } from '@/components/members/MemberListScreen'
import { useNearbyMembers } from '@/api/hooks/users.hooks'

export default function SistersNearbyScreen() {
  const { data, isLoading } = useNearbyMembers({ limit: 50 })
  return (
    <MemberListScreen
      title="Sisters nearby"
      members={data?.items ?? []}
      showLocation
      loading={isLoading}
      emptyMessage={
        data?.basis === 'none'
          ? 'Add your city to your profile to see sisters near you.'
          : 'No one nearby right now.'
      }
    />
  )
}
