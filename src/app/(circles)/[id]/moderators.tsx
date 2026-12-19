import { useMemo, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, useRouter } from 'expo-router'

import { ApiError } from '@/api/client'
import {
  useAssignSpaceMemberRoleMutation,
  useSpaceMembers,
} from '@/api/hooks/spaces.hooks'
import {
  spaceMemberKey,
  spaceMemberUserId,
  spaceMemberView,
  type SpaceMember,
} from '@/api/services/spaces.service'
import { InviteModeratorSheet } from '@/components/community/InviteSheets'
import { Avatar } from '@/components/ui/Avatar'
import { Icon } from '@/components/ui/Icon'
import { Sheet } from '@/components/ui/Sheet'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'
import { initialsOf } from '@/lib/initials'
import { useUIStore } from '@/store'

export default function ModeratorsScreen() {
  const theme = useTheme()
  const router = useRouter()
  const { id } = useLocalSearchParams<{ id: string }>()
  const showToast = useUIStore((s) => s.showToast)

  const { data: members = [], isPending } = useSpaceMembers(id ?? '')
  const { mutateAsync: assignRole } = useAssignSpaceMemberRoleMutation()

  const moderators = useMemo(
    () => members.filter((m) => m.role === 'MODERATOR' || m.role === 'LEADER'),
    [members],
  )

  const [inviteVisible, setInviteVisible] = useState(false)
  const [selected, setSelected] = useState<SpaceMember | null>(null)
  const [removing, setRemoving] = useState(false)

  const removeModerator = async () => {
    if (!selected || !id) return
    setRemoving(true)
    try {
      await assignRole({
        id,
        memberId: spaceMemberKey(selected),
        role: 'MEMBER',
      })
      showToast('Moderator removed.', 'success')
      setSelected(null)
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : 'Could not remove this moderator. Please try again.',
        'error',
      )
    } finally {
      setRemoving(false)
    }
  }

  const selectedView = selected ? spaceMemberView(selected) : null

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.bgAlt }]}
      edges={['top', 'bottom']}
    >
      <View style={styles.header}>
        <Pressable
          style={[styles.roundButton, { backgroundColor: theme.surface }]}
          onPress={() => router.back()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Icon name="chevron.left" size={18} tintColor={theme.text} />
        </Pressable>
        <Text variant="h3" style={styles.title}>
          Moderators
        </Text>
        <Pressable
          style={[styles.roundButton, { backgroundColor: theme.brandText }]}
          onPress={() => setInviteVisible(true)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Invite a moderator"
        >
          <Icon name="plus" size={18} tintColor={theme.surface} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        {isPending ? (
          <Text style={[styles.empty, { color: theme.textMuted }]}>
            Loading moderators…
          </Text>
        ) : moderators.length === 0 ? (
          <Text style={[styles.empty, { color: theme.textMuted }]}>
            No moderators yet. Tap + to invite one.
          </Text>
        ) : (
          moderators.map((member) => {
            const view = spaceMemberView(member)
            return (
              <View
                key={spaceMemberKey(member)}
                style={[styles.row, { backgroundColor: theme.surface }]}
              >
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
                  onPress={() => setSelected(member)}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel={`Actions for ${view.displayName}`}
                >
                  <Icon name="ellipsis" size={18} tintColor={theme.text} />
                </Pressable>
              </View>
            )
          })
        )}
      </ScrollView>

      <Sheet visible={selected !== null} onClose={() => setSelected(null)}>
        {selected && selectedView && (
          <View>
            <View style={styles.sheetPerson}>
              <Avatar
                source={
                  selectedView.avatarUrl
                    ? { uri: selectedView.avatarUrl }
                    : undefined
                }
                initials={initialsOf(selectedView.displayName)}
                size="sm"
              />
              <View style={styles.rowText}>
                <Text style={[styles.name, { color: theme.text }]}>
                  {selectedView.displayName}
                </Text>
                {!!selectedView.handle && (
                  <Text style={[styles.handle, { color: theme.textMuted }]}>
                    @{selectedView.handle}
                  </Text>
                )}
              </View>
            </View>
            <View style={[styles.divider, { backgroundColor: theme.border }]} />

            <Pressable
              style={styles.sheetRow}
              onPress={() => {
                const userId = spaceMemberUserId(selected)
                setSelected(null)
                if (userId) router.push(`/(community)/profile/${userId}`)
              }}
            >
              <Icon
                name="person.crop.circle"
                size={20}
                tintColor={theme.text}
              />
              <Text style={[styles.sheetRowText, { color: theme.text }]}>
                View Profile
              </Text>
              <Icon name="chevron.right" size={14} tintColor={theme.text} />
            </Pressable>
            <Pressable
              style={styles.sheetRow}
              onPress={removeModerator}
              disabled={removing}
            >
              <Icon name="nosign" size={20} tintColor={theme.danger} />
              <Text style={[styles.sheetRowText, { color: theme.danger }]}>
                Remove as Moderator
              </Text>
              <Icon name="chevron.right" size={14} tintColor={theme.danger} />
            </Pressable>

            <Pressable
              style={[styles.cancel, { backgroundColor: theme.brandSoft }]}
              onPress={() => setSelected(null)}
            >
              <Text style={[styles.cancelText, { color: theme.brandText }]}>
                Cancel
              </Text>
            </Pressable>
          </View>
        )}
      </Sheet>

      {id ? (
        <InviteModeratorSheet
          visible={inviteVisible}
          spaceId={id}
          members={members}
          onClose={() => setInviteVisible(false)}
        />
      ) : null}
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
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  roundButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 17,
  },
  list: {
    padding: 16,
    gap: 10,
  },
  empty: {
    textAlign: 'center',
    marginTop: 40,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    padding: 14,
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
  sheetPerson: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 14,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginBottom: 6,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 16,
  },
  sheetRowText: {
    flex: 1,
    fontSize: 16,
  },
  cancel: {
    marginTop: 12,
    height: 52,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: 16,
    fontWeight: '600',
  },
})
