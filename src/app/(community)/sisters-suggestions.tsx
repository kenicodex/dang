import { useRecommendations } from '@/api/hooks/users.hooks'
import { MemberListScreen } from '@/components/members/MemberListScreen'

export default function SuggestionsScreen() {
  const { data: recommendations = [], isLoading } = useRecommendations()
  return (
    <MemberListScreen
      title="Suggestions"
      members={recommendations.map((match) => match.profile)}
      loading={isLoading}
      emptyMessage="No suggestions right now."
    />
  )
}
