import { MemberListScreen } from '@/components/members/MemberListScreen'
import type { MemberProfile } from '@/types/members'

// No API endpoint yet for members nearby the current user.
const nearbyMembers: MemberProfile[] = []

export default function SistersNearbyScreen() {
  return (
    <MemberListScreen
      title="Sisters nearby"
      members={nearbyMembers}
      showLocation
      emptyMessage="No one nearby right now."
    />
  )
}
