import { TextInput } from '@/components/ui/AppText'
import { useMemo, useState } from 'react'
import {
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native'
import { ApiError } from '@/api/client'
import {
  useAssignSpaceMemberRoleMutation,
  useInviteToSpaceMutation,
} from '@/api/hooks/spaces.hooks'
import { useMemberSearch } from '@/api/hooks/users.hooks'
import {
  spaceMemberKey,
  spaceMemberUserId,
  spaceMemberView,
  type SpaceMember,
} from '@/api/services/spaces.service'
import { Avatar } from '@/components/ui/Avatar'
import { Icon } from '@/components/ui/Icon'
import { Sheet } from '@/components/ui/Sheet'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'
import { initialsOf } from '@/lib/initials'
import { useUIStore } from '@/store'
import { colors } from '@/theme/colors'

interface SearchFieldProps {
  value: string
  onChangeText: (value: string) => void
  placeholder: string
}

function SearchField({ value, onChangeText, placeholder }: SearchFieldProps) {
  const theme = useTheme()
  return (
    <View style={[styles.search, { backgroundColor: theme.bgAlt }]}>
      <Icon name="magnifyingglass" size={16} tintColor={theme.textMuted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.textMuted}
        autoCapitalize="none"
        autoCorrect={false}
        style={[styles.searchInput, { color: theme.text }]}
      />
    </View>
  )
}

interface InviteMembersSheetProps {
  visible: boolean
  spaceId: string
  /** Current space members, used to hide people already in the space. */
  members?: SpaceMember[]
  /** Admins (moderators and owners) also see the member list. */
  isAdmin?: boolean
  onClose: () => void
}

const ROLE_LABEL: Record<string, string> = {
  LEADER: 'Owner',
  MODERATOR: 'Moderator',
  MEMBER: 'Member',
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Invite by search or by email, and (for admins) see who is in the space. */
export function InviteMembersSheet({
  visible,
  spaceId,
  members = [],
  isAdmin = false,
  onClose,
}: InviteMembersSheetProps) {
  const theme = useTheme()
  const { height: windowHeight } = useWindowDimensions()
  const showToast = useUIStore((s) => s.showToast)
  const [tab, setTab] = useState<'invite' | 'members'>('invite')
  const [mode, setMode] = useState<'search' | 'email'>('search')
  const [query, setQuery] = useState('')
  const [email, setEmail] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [sending, setSending] = useState(false)
  const { data: results = [], isFetching } = useMemberSearch(query)
  const { mutateAsync: inviteToSpace } = useInviteToSpaceMutation()

  const memberIds = useMemo(
    () =>
      new Set(
        members
          .map((m) => spaceMemberUserId(m))
          .filter((id): id is string => !!id),
      ),
    [members],
  )
  const visibleResults = results.filter((person) => !memberIds.has(person.id))

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const finish = (message: string) => {
    showToast(message, 'success')
    setSelected(new Set())
    setQuery('')
    setEmail('')
    onClose()
  }

  const sendToSelected = async () => {
    setSending(true)
    try {
      for (const userId of selected) {
        await inviteToSpace({ id: spaceId, input: { userId } })
      }
      finish(
        selected.size === 1 ? 'Invite sent.' : `${selected.size} invites sent.`,
      )
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : 'Could not send invites. Please try again.',
        'error',
      )
    } finally {
      setSending(false)
    }
  }

  const sendByEmail = async () => {
    const address = email.trim()
    if (!EMAIL_PATTERN.test(address)) {
      showToast('Enter a valid email address.', 'error')
      return
    }
    setSending(true)
    try {
      await inviteToSpace({ id: spaceId, input: { email: address } })
      finish('Invite sent.')
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : 'Could not send the invite. Please try again.',
        'error',
      )
    } finally {
      setSending(false)
    }
  }

  const segment = (
    value: string,
    label: string,
    active: boolean,
    onPress: () => void,
  ) => (
    <Pressable
      key={value}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[
        styles.segment,
        { backgroundColor: active ? theme.brandSoft : theme.bgAlt },
      ]}
    >
      <Text
        style={[
          styles.segmentText,
          { color: active ? theme.brandText : theme.textMuted },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  )

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Invite Members"
      snapPoint={Math.round(windowHeight * 0.85)}
    >
      {isAdmin && (
        <View style={styles.segmentRow}>
          {segment('invite', 'Invite', tab === 'invite', () =>
            setTab('invite'),
          )}
          {segment(
            'members',
            `Members (${members.length})`,
            tab === 'members',
            () => setTab('members'),
          )}
        </View>
      )}

      {tab === 'members' ? (
        <ScrollView
          style={styles.list}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
        >
          {members.length === 0 ? (
            <Text style={[styles.hint, { color: theme.textMuted }]}>
              No members yet.
            </Text>
          ) : (
            members.map((member) => {
              const view = spaceMemberView(member)
              return (
                <View key={spaceMemberKey(member)} style={styles.row}>
                  <Avatar
                    source={
                      view.avatarUrl ? { uri: view.avatarUrl } : undefined
                    }
                    initials={initialsOf(view.displayName)}
                    size="sm"
                  />
                  <View style={styles.rowText}>
                    <Text style={[styles.name, { color: theme.text }]}>
                      {view.displayName}
                    </Text>
                    <Text style={[styles.handle, { color: theme.textMuted }]}>
                      {view.handle ? `@${view.handle}` : ''}
                    </Text>
                  </View>
                  <Text style={[styles.handle, { color: theme.textSoft }]}>
                    {ROLE_LABEL[member.role ?? 'MEMBER'] ?? 'Member'}
                  </Text>
                </View>
              )
            })
          )}
        </ScrollView>
      ) : (
        <>
          <View style={styles.segmentRow}>
            {segment('search', 'Search members', mode === 'search', () =>
              setMode('search'),
            )}
            {segment('email', 'By email', mode === 'email', () =>
              setMode('email'),
            )}
          </View>

          {mode === 'search' ? (
            <>
              <SearchField
                value={query}
                onChangeText={setQuery}
                placeholder="Search members"
              />
              <ScrollView
                style={styles.list}
                keyboardShouldPersistTaps="handled"
              >
                {query.trim().length === 0 ? (
                  <Text style={[styles.hint, { color: theme.textMuted }]}>
                    Search for a member to invite.
                  </Text>
                ) : isFetching && visibleResults.length === 0 ? (
                  <Text style={[styles.hint, { color: theme.textMuted }]}>
                    Searching…
                  </Text>
                ) : (
                  visibleResults.map((person) => {
                    const isOn = selected.has(person.id)
                    return (
                      <Pressable
                        key={person.id}
                        style={styles.row}
                        onPress={() => toggle(person.id)}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: isOn }}
                      >
                        <Avatar
                          source={
                            person.avatarUrl
                              ? { uri: person.avatarUrl }
                              : undefined
                          }
                          initials={initialsOf(person.displayName)}
                          size="sm"
                        />
                        <View style={styles.rowText}>
                          <Text style={[styles.name, { color: theme.text }]}>
                            {person.displayName}
                          </Text>
                          <Text
                            style={[styles.handle, { color: theme.textMuted }]}
                          >
                            @{person.handle}
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.checkbox,
                            {
                              borderColor: isOn
                                ? theme.brandText
                                : theme.border,
                              backgroundColor: isOn
                                ? theme.brandText
                                : 'transparent',
                            },
                          ]}
                        >
                          {isOn && (
                            <Icon
                              name="checkmark"
                              size={12}
                              tintColor={colors.light.neutral.white}
                            />
                          )}
                        </View>
                      </Pressable>
                    )
                  })
                )}
              </ScrollView>
              <Pressable
                style={[
                  styles.primary,
                  {
                    backgroundColor: theme.brandText,
                    opacity: selected.size === 0 || sending ? 0.5 : 1,
                  },
                ]}
                onPress={sendToSelected}
                disabled={selected.size === 0 || sending}
                accessibilityRole="button"
              >
                <Text style={styles.primaryText}>Send Invite</Text>
              </Pressable>
            </>
          ) : (
            <>
              <View style={[styles.search, { backgroundColor: theme.bgAlt }]}>
                <Icon name="envelope" size={16} tintColor={theme.textMuted} />
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="name@example.com"
                  placeholderTextColor={theme.textMuted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  style={[styles.searchInput, { color: theme.text }]}
                />
              </View>
              <Text style={[styles.hint, { color: theme.textMuted }]}>
                We&rsquo;ll email them a link to join this space.
              </Text>
              <Pressable
                style={[
                  styles.primary,
                  {
                    backgroundColor: theme.brandText,
                    opacity: !email.trim() || sending ? 0.5 : 1,
                  },
                ]}
                onPress={sendByEmail}
                disabled={!email.trim() || sending}
                accessibilityRole="button"
              >
                <Text style={styles.primaryText}>Send Email Invite</Text>
              </Pressable>
            </>
          )}
        </>
      )}
    </Sheet>
  )
}

interface InviteModeratorSheetProps {
  visible: boolean
  spaceId: string
  members: SpaceMember[]
  onClose: () => void
}

/** Pick existing members and make them moderators. */
export function InviteModeratorSheet({
  visible,
  spaceId,
  members,
  onClose,
}: InviteModeratorSheetProps) {
  const theme = useTheme()
  const showToast = useUIStore((s) => s.showToast)
  const [query, setQuery] = useState('')
  const [invitedIds, setInvitedIds] = useState<Set<string>>(new Set())
  const [pendingId, setPendingId] = useState<string | null>(null)
  const { mutateAsync: assignRole } = useAssignSpaceMemberRoleMutation()

  const candidates = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return members
      .filter((m) => m.role !== 'MODERATOR' && m.role !== 'LEADER')
      .filter((m) => {
        if (!needle) return true
        const view = spaceMemberView(m)
        return (
          view.displayName.toLowerCase().includes(needle) ||
          (view.handle ?? '').toLowerCase().includes(needle)
        )
      })
  }, [members, query])

  const invite = async (member: SpaceMember) => {
    const memberId = spaceMemberKey(member)
    setPendingId(memberId)
    try {
      await assignRole({ id: spaceId, memberId, role: 'MODERATOR' })
      setInvitedIds((prev) => new Set(prev).add(memberId))
      showToast('Moderator added.', 'success')
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : 'Could not add this moderator. Please try again.',
        'error',
      )
    } finally {
      setPendingId(null)
    }
  }

  return (
    <Sheet visible={visible} onClose={onClose} title="Invite a moderator">
      <Text style={[styles.subtitle, { color: theme.textMuted }]}>
        Add trusted members to help manage this space
      </Text>
      <SearchField
        value={query}
        onChangeText={setQuery}
        placeholder="Search members"
      />
      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
      >
        {candidates.length === 0 ? (
          <Text style={[styles.hint, { color: theme.textMuted }]}>
            No members to invite.
          </Text>
        ) : (
          candidates.map((member) => {
            const view = spaceMemberView(member)
            const key = spaceMemberKey(member)
            const done = invitedIds.has(key)
            return (
              <View key={key} style={styles.row}>
                <Avatar
                  source={view.avatarUrl ? { uri: view.avatarUrl } : undefined}
                  initials={initialsOf(view.displayName)}
                  size="sm"
                />
                <View style={styles.rowText}>
                  <Text style={[styles.name, { color: theme.text }]}>
                    {view.displayName}
                  </Text>
                  {!!view.handle && (
                    <Text style={[styles.handle, { color: theme.textMuted }]}>
                      @{view.handle}
                    </Text>
                  )}
                </View>
                <Pressable
                  style={[
                    styles.inviteButton,
                    {
                      backgroundColor: done ? theme.bgAlt : theme.brandText,
                      opacity: pendingId === key ? 0.6 : 1,
                    },
                  ]}
                  onPress={() => invite(member)}
                  disabled={done || pendingId !== null}
                  accessibilityRole="button"
                >
                  <Text
                    style={[
                      styles.inviteText,
                      {
                        color: done
                          ? theme.textMuted
                          : colors.light.neutral.white,
                      },
                    ]}
                  >
                    {done ? 'Invited' : 'Invite'}
                  </Text>
                </Pressable>
              </View>
            )
          })
        )}
      </ScrollView>
    </Sheet>
  )
}

const styles = StyleSheet.create({
  segmentRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  segment: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 999,
    alignItems: 'center',
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '700',
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    borderRadius: 999,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 0,
  },
  subtitle: {
    fontSize: 13,
    marginBottom: 12,
  },
  list: {
    flexShrink: 1,
    minHeight: 0,
  },
  listContent: {
    paddingBottom: 24,
  },
  hint: {
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: 24,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  rowText: {
    flex: 1,
  },
  name: {
    fontSize: 15,
    fontWeight: '500',
  },
  handle: {
    fontSize: 13,
    marginTop: 1,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inviteButton: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 999,
  },
  inviteText: {
    fontSize: 14,
    fontWeight: '600',
  },
  primary: {
    marginTop: 16,
    height: 52,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    color: colors.light.neutral.white,
    fontSize: 16,
    fontWeight: '600',
  },
})
