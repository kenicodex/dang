import { TextInput } from '@/components/ui/AppText'
import { LoadingState } from '@/components/ui/ContentState'
import { useTheme } from '@/hooks/use-theme'
import { useState, type ReactNode } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { Icon } from '@/components/ui/Icon'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Text } from '@/components/ui/Text'
import {
  useMemberProfilesByIds,
  useMemberDirectory,
  useMemberSearch,
  useRecommendations,
} from '@/api/hooks/users.hooks'
import {
  useAddGroupMembers,
  useCreateGroupChat,
  useStartDirectMessage,
} from '@/api/hooks/chat.hooks'
import { contactDisplayName } from '@/components/chat'
import { useMembersStore } from '@/store/useMembersStore'
import { useUIStore } from '@/store/useUIStore'
import { colors } from '@/theme/colors'
import { initialsOf } from '@/lib/initials'
import { ApiError } from '@/api/client'
import type { MemberProfile } from '@/types/members'

const GROUP_NAME_MIN = 2
const GROUP_MEMBER_MAX = 50

function openChannel(channelId: string) {
  router.replace(`/(chat)/thread/${channelId}`)
}

function errorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError ? error.message : fallback
}

export default function NewMessagesScreen() {
  const theme = useTheme()
  const { mode, addTo } = useLocalSearchParams<{
    mode?: string
    addTo?: string
  }>()
  const isGroup = mode === 'group' || !!addTo
  const addingToExisting = !!addTo
  const showToast = useUIStore((s) => s.showToast)

  const [query, setQuery] = useState('')
  const [groupName, setGroupName] = useState('')
  const [selected, setSelected] = useState<MemberProfile[]>([])

  const recentSearchIds = useMembersStore((s) => s.recentSearchIds)
  const removeRecentSearch = useMembersStore((s) => s.removeRecentSearch)
  const clearRecentSearches = useMembersStore((s) => s.clearRecentSearches)
  const addRecentSearch = useMembersStore((s) => s.addRecentSearch)

  const startDirectMessage = useStartDirectMessage()
  const createGroup = useCreateGroupChat()
  const addMembers = useAddGroupMembers()
  const busy =
    startDirectMessage.isPending ||
    createGroup.isPending ||
    addMembers.isPending

  const recentProfiles = useMemberProfilesByIds(isGroup ? [] : recentSearchIds)
  const recents = recentSearchIds
    .map((id) => recentProfiles.get(id))
    .filter((m): m is NonNullable<typeof m> => !!m)

  const { data: searchData, isLoading: searchLoading } = useMemberSearch(query)
  const results = query.trim() ? (searchData ?? []) : []

  // Suggested members shown before the user types anything.
  const { data: recommendations } = useRecommendations()
  const { data: directory } = useMemberDirectory({ limit: 20, offset: 0 })
  // Drop any entry without a profile id: the row needs it for its key and actions.
  const usable = (m: MemberProfile | null | undefined): m is MemberProfile =>
    !!m?.id
  const recommended = (recommendations ?? [])
    .map((match) => match?.profile)
    .filter(usable)
  // Fall back to the member directory when there are no recommendations.
  const candidates =
    recommended.length > 0
      ? recommended
      : (directory?.items ?? []).filter(usable)
  const suggestions = candidates.filter((m) => !recentSearchIds.includes(m.id))

  const isSelected = (id: string) => selected.some((m) => m.id === id)

  const toggleSelected = (member: MemberProfile) => {
    if (isSelected(member.id)) {
      setSelected((list) => list.filter((m) => m.id !== member.id))
      return
    }
    if (selected.length >= GROUP_MEMBER_MAX) {
      showToast(`A group can have up to ${GROUP_MEMBER_MAX} members.`, 'info')
      return
    }
    setSelected((list) => [...list, member])
  }

  const openDirect = (member: MemberProfile) => {
    addRecentSearch(member.id)
    startDirectMessage.mutate(member.id, {
      onSuccess: (channel) => openChannel(channel.channelId),
      onError: (e) =>
        showToast(errorMessage(e, "Couldn't start that chat."), 'error'),
    })
  }

  const submitGroup = () => {
    if (addingToExisting && addTo) {
      addMembers.mutate(
        { channelId: addTo, input: { memberIds: selected.map((m) => m.id) } },
        {
          onSuccess: () => router.back(),
          onError: (e) =>
            showToast(errorMessage(e, "Couldn't add those members."), 'error'),
        },
      )
      return
    }
    const name = groupName.trim()
    if (name.length < GROUP_NAME_MIN || selected.length === 0) return
    createGroup.mutate(
      { name, memberIds: selected.map((m) => m.id) },
      {
        onSuccess: (channel) => openChannel(channel.channelId),
        onError: (e) =>
          showToast(errorMessage(e, "Couldn't create the group."), 'error'),
      },
    )
  }

  const canCreateGroup =
    (addingToExisting || groupName.trim().length >= GROUP_NAME_MIN) &&
    selected.length > 0 &&
    !busy

  const memberRow = (member: MemberProfile, trailing?: ReactNode) => (
    <Pressable
      key={member.id}
      style={styles.recentRow}
      onPress={() => (isGroup ? toggleSelected(member) : openDirect(member))}
      disabled={busy}
      accessibilityRole="button"
      accessibilityLabel={
        isGroup
          ? `${isSelected(member.id) ? 'Remove' : 'Add'} ${member.displayName}`
          : `Message ${member.displayName}`
      }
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
        <Text style={[styles.recentHandle, { color: theme.textMuted }]}>
          {member.handle}
        </Text>
      </View>
      {trailing}
    </Pressable>
  )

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
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Icon name="chevron.left" size={18} tintColor={theme.text} />
        </Pressable>
        <Text variant="h3" style={styles.navTitle}>
          {addingToExisting
            ? 'Add Members'
            : isGroup
              ? 'New Group'
              : 'New Messages'}
        </Text>
        <View style={styles.navSpacer} />
      </View>

      {isGroup && !addingToExisting && (
        <View
          style={[styles.groupNameField, { backgroundColor: theme.surface }]}
        >
          <TextInput
            value={groupName}
            onChangeText={setGroupName}
            placeholder="Group name"
            placeholderTextColor={theme.textSoft}
            style={[styles.searchInput, { color: theme.text }]}
            maxLength={80}
            editable={!busy}
          />
        </View>
      )}

      {isGroup && selected.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {selected.map((member) => (
            <Pressable
              key={member.id}
              style={[styles.chip, { backgroundColor: theme.surface }]}
              onPress={() => toggleSelected(member)}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${member.displayName}`}
            >
              <Text style={[styles.chipText, { color: theme.text }]}>
                {member.displayName}
              </Text>
              <Icon name="xmark" size={12} tintColor={theme.text} />
            </Pressable>
          ))}
        </ScrollView>
      )}

      <View style={styles.searchRow}>
        <View style={[styles.searchField, { backgroundColor: theme.surface }]}>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={isGroup ? 'Add members' : 'Search members'}
            placeholderTextColor={theme.textSoft}
            style={[styles.searchInput, { color: theme.text }]}
            autoFocus={!isGroup}
            editable={!busy}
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
            results.map((member) =>
              memberRow(
                member,
                isGroup && isSelected(member.id) ? (
                  <Icon
                    name="checkmark.circle.fill"
                    size={20}
                    tintColor={colors.light.primary[500]}
                  />
                ) : undefined,
              ),
            )
          ) : (
            <Text style={[styles.empty, { color: theme.textMuted }]}>
              No one found for &ldquo;{query}&rdquo;
            </Text>
          )
        ) : (
          <>
            {!isGroup && recents.length > 0 && (
              <>
                <View style={styles.sectionHeader}>
                  <Text variant="label" style={styles.sectionLabel}>
                    Recents
                  </Text>
                  <Pressable onPress={clearRecentSearches} hitSlop={8}>
                    <Text style={styles.clearAll}>clear all</Text>
                  </Pressable>
                </View>
                {recents.map((member) =>
                  memberRow(
                    member,
                    <Pressable
                      style={styles.recentRemove}
                      onPress={() => removeRecentSearch(member.id)}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${member.displayName} from recents`}
                    >
                      <Icon name="xmark" size={16} tintColor={theme.text} />
                    </Pressable>,
                  ),
                )}
              </>
            )}
            {suggestions.length > 0 && (
              <>
                <View style={styles.sectionHeader}>
                  <Text variant="label" style={styles.sectionLabel}>
                    Suggested
                  </Text>
                </View>
                {suggestions.map((member) => memberRow(member))}
              </>
            )}
          </>
        )}
      </ScrollView>

      {isGroup && (
        <View style={styles.footer}>
          <Button
            title={
              addingToExisting
                ? addMembers.isPending
                  ? 'Adding…'
                  : 'Add members'
                : createGroup.isPending
                  ? 'Creating…'
                  : `Create group${selected.length ? ` (${selected.length + 1})` : ''}`
            }
            onPress={submitGroup}
            disabled={!canCreateGroup}
            loading={createGroup.isPending || addMembers.isPending}
          />
        </View>
      )}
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
  groupNameField: {
    borderRadius: 999,
    paddingHorizontal: 16,
    height: 44,
    justifyContent: 'center',
    marginHorizontal: 20,
    marginTop: 16,
  },
  chipRow: {
    paddingHorizontal: 20,
    gap: 8,
    marginTop: 12,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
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
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    paddingTop: 8,
  },
})
