import { BackButton } from '@/components/ui/BackButton'
import { LoadingState } from '@/components/ui/ContentState'
import { Icon } from '@/components/ui/Icon'
import { useTheme } from '@/hooks/use-theme'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useNearbyMembers, useRecommendations } from '@/api/hooks/users.hooks'
import { NearbyMemberCard, SuggestedMemberCard } from '@/components/members'
import { Text } from '@/components/ui/Text'

import { EmptyState } from '@/components/ui/EmptyState'
import { usePullToRefresh } from '@/hooks/usePullToRefresh'
import { useMembersStore } from '@/store'
import { colors } from '@/theme/colors'

// Filter chips. Each one matches a member's occupation or industry.
const CHIPS = [
  'All',
  'Finance',
  'Business',
  'Networking',
  'Social',
  'Media',
  'Tech',
  'Faith',
  'Other',
]

/** True when the chip matches the member's occupation or industry. */
function occupationMatches(
  member: { occupation?: string | null; industry?: string | null },
  category: string,
) {
  if (category === 'All') return true
  const occupation = [member.occupation, member.industry]
    .filter((v): v is string => !!v)
    .map((v) => v.toLowerCase())
  if (occupation.length === 0) return false
  const matches = (label: string) =>
    occupation.some((o) => o.includes(label) || label.includes(o))
  if (category === 'Other') {
    // Other: members whose occupation does not match any named chip.
    const named = CHIPS.filter((c) => c !== 'All' && c !== 'Other')
    return !named.some((c) => matches(c.toLowerCase()))
  }
  return matches(category.toLowerCase())
}

function Section({
  title,
  onSeeAll,
}: {
  title: string
  onSeeAll?: () => void
}) {
  const theme = useTheme()
  return (
    <View style={styles.sectionHeader}>
      <Text style={[styles.sectionTitle, { color: theme.text }]}>{title}</Text>
      {onSeeAll && (
        <Text style={styles.seeAll} onPress={onSeeAll}>
          see all
        </Text>
      )}
    </View>
  )
}

export default function SistersNearYouScreen() {
  const theme = useTheme()
  const { refreshControl } = usePullToRefresh()
  const router = useRouter()
  const followingIds = useMembersStore((s) => s.followingIds)
  const toggleFollow = useMembersStore((s) => s.toggleFollow)

  const [category, setCategory] = useState('All')
  const [dismissedIds, setDismissedIds] = useState<string[]>([])
  const { data: recommendations = [], isLoading: recLoading } =
    useRecommendations()
  const { data: nearbyResult, isLoading: nearbyLoading } = useNearbyMembers({
    limit: 50,
  })
  // Filtered by occupation on the client, so the chips work on who they are, not their interests.
  const nearby = (nearbyResult?.items ?? []).filter(
    (member) =>
      !dismissedIds.includes(member.id) && occupationMatches(member, category),
  )

  const suggested = recommendations
    .map((match) => match.profile)
    .filter((member) => !dismissedIds.includes(member.id))

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: theme.bgAlt },
        { backgroundColor: theme.bgAlt },
      ]}
      edges={['top']}
    >
      <View style={styles.header}>
        <BackButton />
        <Text variant="h3" style={styles.title}>
          Sisters near you
        </Text>
        <Pressable
          style={[
            styles.searchButton,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
          onPress={() => router.push('/(community)/sisters-search')}
        >
          <Icon name="magnifyingglass" size={16} tintColor={theme.text} />
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.categoryScroll}
        contentContainerStyle={styles.categoryContent}
      >
        {CHIPS.map((c) => {
          const isSelected = category === c
          return (
            <Pressable
              key={c}
              onPress={() => setCategory(c)}
              style={[
                [styles.categoryPill, { backgroundColor: theme.surface }],
                isSelected && styles.categoryPillSelected,
              ]}
            >
              <Text
                style={[
                  [styles.categoryLabel, { color: theme.text }],
                  isSelected && styles.categoryLabelSelected,
                ]}
              >
                {c}
              </Text>
            </Pressable>
          )
        })}
      </ScrollView>

      <ScrollView
        refreshControl={refreshControl}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Section
          title="sisters nearby"
          onSeeAll={() => router.push('/(community)/sisters-nearby')}
        />
        <ScrollView
          keyboardShouldPersistTaps="handled"
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.hScroll}
          contentContainerStyle={styles.hScrollContent}
        >
          {nearbyLoading && <LoadingState variant="list" count={3} />}
          {nearby.map((member) => (
            <NearbyMemberCard
              key={member.id}
              member={{
                ...member,
                isFollowing: followingIds.includes(member.id),
              }}
              onPress={() => router.push(`/(community)/profile/${member.id}`)}
              onToggleFollow={() => toggleFollow(member.id)}
              onDismiss={() => setDismissedIds((prev) => [...prev, member.id])}
            />
          ))}
          {!nearbyLoading && nearby.length === 0 && (
            <EmptyState
              title="No one nearby right now"
              description={
                nearbyResult?.basis === 'none'
                  ? 'Add your city to your profile so we can find sisters near you.'
                  : undefined
              }
            />
          )}
        </ScrollView>

        <Section
          title="people you may know"
          onSeeAll={() => router.push('/(community)/sisters-suggestions')}
        />
        <View style={styles.grid}>
          {recLoading && <LoadingState variant="list" count={3} />}
          {suggested.map((member) => (
            <SuggestedMemberCard
              key={member.id}
              member={{
                ...member,
                isFollowing: followingIds.includes(member.id),
              }}
              onPress={() => router.push(`/(community)/profile/${member.id}`)}
              onToggleFollow={() => toggleFollow(member.id)}
              onDismiss={() => setDismissedIds((prev) => [...prev, member.id])}
            />
          ))}
          {!recLoading && suggested.length === 0 && (
            <EmptyState title="No more suggestions right now" />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 4,
  },
  title: {
    flex: 1,
    textAlign: 'center',
  },
  searchButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryScroll: {
    marginTop: 14,
    flexGrow: 0,
  },
  categoryContent: {
    paddingHorizontal: 20,
    gap: 8,
    alignItems: 'center',
  },
  categoryPill: {
    height: 36,
    paddingHorizontal: 16,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryPillSelected: {
    backgroundColor: colors.light.primary[500],
  },
  categoryLabel: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 18,
  },
  categoryLabelSelected: {
    color: colors.light.neutral.white,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 32,
    gap: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '500',
  },
  seeAll: {
    color: colors.light.primary[500],
    fontWeight: '600',
    fontSize: 13,
  },
  hScroll: {
    flexGrow: 0,
    marginHorizontal: -20,
  },
  hScrollContent: {
    paddingHorizontal: 20,
    gap: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  empty: {
    paddingHorizontal: 4,
  },
})
