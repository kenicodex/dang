import { LoadingState } from '@/components/ui/ContentState'
import { useTheme } from '@/hooks/use-theme'
import { useState } from 'react'
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native'
import { router } from 'expo-router'
import { Icon } from '@/components/ui/Icon'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Avatar } from '@/components/ui/Avatar'
import { Text } from '@/components/ui/Text'
import {
  useMemberProfilesByIds,
  useMemberSearch,
} from '@/api/hooks/users.hooks'
import { contactDisplayName } from '@/components/chat'
import { useMembersStore } from '@/store/useMembersStore'
import { colors } from '@/theme/colors'
import { initialsOf } from '@/lib/initials'

function threadIdForMember(memberId: string) {
  return `thread-${memberId.replace('mem-', '')}`
}

export default function NewMessagesScreen() {
  const theme = useTheme()
  const [query, setQuery] = useState('')
  const recentSearchIds = useMembersStore((s) => s.recentSearchIds)
  const removeRecentSearch = useMembersStore((s) => s.removeRecentSearch)
  const clearRecentSearches = useMembersStore((s) => s.clearRecentSearches)
  const addRecentSearch = useMembersStore((s) => s.addRecentSearch)

  const recentProfiles = useMemberProfilesByIds(recentSearchIds)
  const recents = recentSearchIds
    .map((id) => recentProfiles.get(id))
    .filter((m): m is NonNullable<typeof m> => !!m)

  const { data: searchData, isLoading: searchLoading } = useMemberSearch(query)
  const results = query.trim() ? (searchData ?? []) : []

  const openThread = (memberId: string) => {
    addRecentSearch(memberId)
    router.push(`/(chat)/thread/${threadIdForMember(memberId)}`)
  }

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: theme.bg },
        { backgroundColor: theme.bg },
      ]}
      edges={['top']}
    >
      <View style={styles.navRow}>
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
        <Text variant="h3" style={styles.navTitle}>
          New Messages
        </Text>
        <View style={styles.navSpacer} />
      </View>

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
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder=""
            placeholderTextColor={theme.textSoft}
            style={[styles.searchInput, { color: theme.text }]}
            autoFocus
          />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {query.trim() ? (
          searchLoading ? (
            <LoadingState variant="list" count={3} />
          ) : results.length > 0 ? (
            results.map((member) => (
              <Pressable
                key={member.id}
                style={styles.recentRow}
                onPress={() => openThread(member.id)}
              >
                <Avatar
                  uri={member.avatarUrl}
                  initials={initialsOf(member.displayName)}
                  size="md"
                />
                <View style={styles.recentInfo}>
                  <Text style={[styles.recentName, { color: theme.text }]}>
                    {contactDisplayName(member.id, member.displayName)}
                  </Text>
                  <Text
                    style={[styles.recentHandle, { color: theme.textMuted }]}
                  >
                    {member.handle}
                  </Text>
                </View>
              </Pressable>
            ))
          ) : (
            <Text style={[styles.empty, { color: theme.textMuted }]}>
              No one found for &ldquo;{query}&rdquo;
            </Text>
          )
        ) : (
          recents.length > 0 && (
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
                  onPress={() => openThread(member.id)}
                >
                  <Avatar
                    uri={member.avatarUrl}
                    initials={initialsOf(member.displayName)}
                    size="md"
                  />
                  <View style={styles.recentInfo}>
                    <Text style={[styles.recentName, { color: theme.text }]}>
                      {contactDisplayName(member.id, member.displayName)}
                    </Text>
                    <Text
                      style={[styles.recentHandle, { color: theme.textMuted }]}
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
          )
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  navTitle: {
    fontSize: 18,
  },
  navSpacer: {
    width: 36,
    height: 36,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    marginTop: 16,
  },
  searchField: {
    flex: 1,
    borderRadius: 999,
    paddingHorizontal: 16,
    height: 44,
    justifyContent: 'center',
  },
  searchInput: {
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
    fontWeight: '700',
  },
  recentHandle: {
    fontSize: 13,
  },
  recentRemove: {
    padding: 8,
  },
  empty: {
    textAlign: 'center',
    marginTop: 40,
  },
})
