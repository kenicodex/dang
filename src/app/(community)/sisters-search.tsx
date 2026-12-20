import { TextInput } from '@/components/ui/AppText'
import { LoadingState } from '@/components/ui/ContentState'
import { useTheme } from '@/hooks/use-theme'
import { useState } from 'react'
import { router } from 'expo-router'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { Icon } from '@/components/ui/Icon'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Avatar } from '@/components/ui/Avatar'
import { Text } from '@/components/ui/Text'
import { Button } from '@/components/ui/Button'
import { SuggestedMemberCard } from '@/components/members/SuggestedMemberCard'
import { MemberListRow } from '@/components/members/MemberListRow'
import {
  useMemberProfilesByIds,
  useMemberSearch,
  useRecommendations,
} from '@/api/hooks/users.hooks'
import { useMembersStore } from '@/store/useMembersStore'
import { colors } from '@/theme/colors'
import { initialsOf } from '@/lib/initials'
import type { MemberProfile } from '@/types/members'
import { usePullToRefresh } from '@/hooks/usePullToRefresh'

export default function SearchSistersScreen() {
  const theme = useTheme()
  const { refreshControl } = usePullToRefresh()
  const [query, setQuery] = useState('')
  const recentSearchIds = useMembersStore((s) => s.recentSearchIds)
  const removeRecentSearch = useMembersStore((s) => s.removeRecentSearch)
  const clearRecentSearches = useMembersStore((s) => s.clearRecentSearches)
  const followingIds = useMembersStore((s) => s.followingIds)
  const toggleFollow = useMembersStore((s) => s.toggleFollow)
  const addRecentSearch = useMembersStore((s) => s.addRecentSearch)

  const recentProfiles = useMemberProfilesByIds(recentSearchIds)
  const recents = recentSearchIds
    .map((id) => recentProfiles.get(id))
    .filter((member): member is MemberProfile => !!member)
  const { data: recommendations = [], isLoading: recLoading } =
    useRecommendations()
  const suggested = recommendations.map((match) => match.profile)
  const { data: searchResults = [] } = useMemberSearch(query)
  const results = query.trim() ? searchResults : []

  const openProfile = (id: string) => {
    addRecentSearch(id)
    router.push(`/(community)/profile/${id}`)
  }

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: theme.bgAlt },
        { backgroundColor: theme.bgAlt },
      ]}
      edges={['top']}
    >
      <View style={styles.searchRow}>
        <Pressable
          style={[
            styles.backButton,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
          onPress={() => router.back()}
          hitSlop={8}
        >
          <Icon name="chevron.left" size={18} tintColor={theme.text} />
        </Pressable>
        <View
          style={[
            styles.searchField,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
        >
          <Icon name="magnifyingglass" size={16} tintColor={theme.textSoft} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search Sisters"
            placeholderTextColor={theme.textSoft}
            style={[styles.searchInput, { color: theme.text }]}
            autoFocus
          />
        </View>
      </View>

      <ScrollView
        refreshControl={refreshControl}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {query.trim() ? (
          results.length > 0 ? (
            results.map((member) => (
              <MemberListRow
                key={member.id}
                member={member}
                isFollowing={followingIds.includes(member.id)}
                onPress={() => openProfile(member.id)}
                onToggleFollow={() => toggleFollow(member.id)}
              />
            ))
          ) : (
            <Text style={[styles.empty, { color: theme.textMuted }]}>
              No sisters found for &ldquo;{query}&rdquo;
            </Text>
          )
        ) : (
          <>
            {recents.length > 0 && (
              <>
                <View style={styles.sectionHeader}>
                  <Text variant="label" style={styles.sectionLabel}>
                    Recents
                  </Text>
                  <Pressable onPress={clearRecentSearches} hitSlop={8}>
                    <Text style={styles.clearAll}>clear all</Text>
                  </Pressable>
                </View>
                {recents.map((member) => (
                  <Pressable
                    key={member.id}
                    style={styles.recentRow}
                    onPress={() => openProfile(member.id)}
                  >
                    <Avatar
                      uri={member.avatarUrl}
                      initials={initialsOf(member.displayName)}
                      size="md"
                    />
                    <View style={styles.recentInfo}>
                      <Text style={[styles.recentName, { color: theme.text }]}>
                        {member.displayName}
                      </Text>
                      <Text
                        style={[
                          styles.recentHandle,
                          { color: theme.textMuted },
                        ]}
                      >
                        {member.handle}
                      </Text>
                    </View>
                    <Pressable
                      style={styles.recentRemove}
                      onPress={() => removeRecentSearch(member.id)}
                      hitSlop={8}
                    >
                      <Icon name="xmark" size={16} tintColor={theme.text} />
                    </Pressable>
                  </Pressable>
                ))}
              </>
            )}

            <Text
              variant="label"
              style={[styles.sectionLabel, styles.suggestedLabel]}
            >
              Suggested
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ flexGrow: 0 }}
              contentContainerStyle={styles.suggestedContent}
            >
              {recLoading && <LoadingState variant="list" count={3} />}
              {suggested.map((member) => (
                <View key={member.id} style={styles.suggestedCard}>
                  <SuggestedMemberCard
                    member={{
                      ...member,
                      isFollowing: followingIds.includes(member.id),
                    }}
                    onPress={() => openProfile(member.id)}
                    onToggleFollow={() => toggleFollow(member.id)}
                  />
                </View>
              ))}
            </ScrollView>

            <Button
              title="See all"
              variant="secondary"
              onPress={() => router.push('/(community)/sisters-suggestions')}
              style={styles.seeAllButton}
            />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchField: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 999,
    paddingHorizontal: 16,
    height: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  sectionLabel: {
    marginBottom: 4,
  },
  suggestedLabel: {
    marginTop: 16,
    marginBottom: 12,
  },
  clearAll: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.light.primary[500],
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  recentInfo: {
    flex: 1,
    gap: 2,
  },
  recentName: {
    fontSize: 16,
    fontWeight: '500',
  },
  recentHandle: {
    fontSize: 13,
  },
  recentRemove: {
    padding: 8,
  },
  suggestedContent: {
    gap: 12,
    paddingRight: 4,
  },
  suggestedCard: {
    width: 170,
  },
  seeAllButton: {
    marginTop: 20,
    borderRadius: 999,
  },
  empty: {
    textAlign: 'center',
    marginTop: 40,
  },
})
