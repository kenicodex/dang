import { TextInput } from '@/components/ui/AppText'
import { useState } from 'react'
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import * as Clipboard from 'expo-clipboard'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { LoadingState } from '@/components/ui/ContentState'
import { Icon } from '@/components/ui/Icon'
import { Text } from '@/components/ui/Text'
import {
  useInviteLink,
  useLeaveGroup,
  useRemoveGroupMember,
  useResetInviteLink,
  useSetInviteLinkEnabled,
  useUpdateGroupChat,
} from '@/api/hooks/chat.hooks'
import { ApiError } from '@/api/client'
import { useChatClient, useChatThread } from '@/lib/chat/useChat'
import { pickImageFromLibrary } from '@/lib/imagePicker'
import { initialsOf } from '@/lib/initials'
import { uploadsApi } from '@/api/services/uploads.service'
import { useTheme } from '@/hooks/use-theme'
import { useAuthStore } from '@/store/useAuthStore'
import { useUIStore } from '@/store/useUIStore'
import { colors } from '@/theme/colors'

const NAME_MIN = 2
const NAME_MAX = 80
const DESCRIPTION_MAX = 300

function errorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError ? error.message : fallback
}

export default function GroupInfoScreen() {
  const theme = useTheme()
  const { id } = useLocalSearchParams<{ id: string }>()
  const meId = useAuthStore((s) => s.user?.id)
  const showToast = useUIStore((s) => s.showToast)
  const { client, userId } = useChatClient()
  const { thread, roster, createdById, loading } = useChatThread(
    client,
    id,
    meId ?? userId,
  )

  const isCreator = !!meId && createdById === meId
  const isGroup = thread?.kind === 'group'
  const invite = useInviteLink(id, isCreator && isGroup)
  const setInviteEnabled = useSetInviteLinkEnabled()
  const resetInvite = useResetInviteLink()
  const updateGroup = useUpdateGroupChat()
  const removeMember = useRemoveGroupMember()
  const leaveGroup = useLeaveGroup()

  const [nameDraft, setNameDraft] = useState<string | null>(null)
  const [descriptionDraft, setDescriptionDraft] = useState<string | null>(null)
  const [photoBusy, setPhotoBusy] = useState(false)

  if (!thread || !isGroup) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.bg }]}>
        {loading ? (
          <LoadingState variant="list" count={2} />
        ) : (
          <Text style={[styles.empty, { color: theme.textMuted }]}>
            This group is no longer available.
          </Text>
        )}
      </SafeAreaView>
    )
  }

  const name = nameDraft ?? thread.title
  const description = descriptionDraft ?? thread.circle?.description ?? ''
  const nameChanged = nameDraft !== null && nameDraft.trim() !== thread.title
  const descriptionChanged =
    descriptionDraft !== null &&
    descriptionDraft.trim() !== (thread.circle?.description ?? '')
  const canSave =
    isCreator &&
    (nameChanged || descriptionChanged) &&
    name.trim().length >= NAME_MIN &&
    !updateGroup.isPending

  const saveDetails = () => {
    updateGroup.mutate(
      {
        channelId: id,
        input: {
          ...(nameChanged ? { name: name.trim() } : {}),
          ...(descriptionChanged ? { description: description.trim() } : {}),
        },
      },
      {
        onSuccess: () => {
          setNameDraft(null)
          setDescriptionDraft(null)
          showToast('Group updated.', 'success')
        },
        onError: (e) =>
          showToast(errorMessage(e, "Couldn't save the group."), 'error'),
      },
    )
  }

  const changePhoto = async () => {
    const picked = await pickImageFromLibrary()
    if (picked.status !== 'success') return
    setPhotoBusy(true)
    try {
      const upload = await uploadsApi.uploadImage(
        picked.uri,
        'CHAT_GROUP_PHOTO',
      )
      updateGroup.mutate(
        { channelId: id, input: { photoUploadId: upload.uploadId } },
        {
          onSuccess: () => showToast('Group photo updated.', 'success'),
          onError: (e) =>
            showToast(errorMessage(e, "Couldn't update the photo."), 'error'),
        },
      )
    } catch (e) {
      showToast(errorMessage(e, "Couldn't upload the photo."), 'error')
    } finally {
      setPhotoBusy(false)
    }
  }

  const removePhoto = () =>
    updateGroup.mutate(
      { channelId: id, input: { removePhoto: true } },
      {
        onError: (e) =>
          showToast(errorMessage(e, "Couldn't remove the photo."), 'error'),
      },
    )

  const copyLink = async () => {
    const link = invite.data?.url ?? invite.data?.token
    if (!link) return
    await Clipboard.setStringAsync(link)
    showToast('Invite link copied.', 'success')
  }

  const toggleLink = () =>
    setInviteEnabled.mutate(
      { channelId: id, enabled: !invite.data?.enabled },
      {
        onError: (e) =>
          showToast(errorMessage(e, "Couldn't change the link."), 'error'),
      },
    )

  const confirmReset = () =>
    Alert.alert('Reset invite link?', 'The current link will stop working.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset',
        style: 'destructive',
        onPress: () =>
          resetInvite.mutate(id, {
            onError: (e) =>
              showToast(errorMessage(e, "Couldn't reset the link."), 'error'),
          }),
      },
    ])

  const confirmRemove = (memberId: string, memberName: string) =>
    Alert.alert('Remove member?', `Remove ${memberName} from this group?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () =>
          removeMember.mutate(
            { channelId: id, memberId },
            {
              onError: (e) =>
                showToast(errorMessage(e, "Couldn't remove them."), 'error'),
            },
          ),
      },
    ])

  const confirmLeave = () =>
    Alert.alert('Leave group?', 'You will stop receiving its messages.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Leave',
        style: 'destructive',
        onPress: () =>
          leaveGroup.mutate(id, {
            onSuccess: () => router.replace('/(tabs)/chat'),
            onError: (e) =>
              showToast(errorMessage(e, "Couldn't leave the group."), 'error'),
          }),
      },
    ])

  const linkValue = invite.data?.url ?? invite.data?.token ?? ''
  const linkOn = invite.data?.enabled === true

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.bg }]}
      edges={['top']}
    >
      <View style={styles.navRow}>
        <Pressable
          style={[styles.iconButton, { backgroundColor: theme.surface }]}
          onPress={() => router.back()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Icon name="chevron.left" size={18} tintColor={theme.text} />
        </Pressable>
        <Text variant="h3" style={styles.navTitle}>
          Group info
        </Text>
        <View style={styles.navSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Avatar
            uri={thread.avatarUrl}
            initials={initialsOf(thread.title)}
            size="xl"
          />
          {isCreator && (
            <View style={styles.photoActions}>
              <Button
                title={photoBusy ? 'Uploading…' : 'Change photo'}
                size="sm"
                variant="secondary"
                onPress={changePhoto}
                disabled={photoBusy}
              />
              {!!thread.avatarUrl && (
                <Button
                  title="Remove"
                  size="sm"
                  variant="ghost"
                  onPress={removePhoto}
                />
              )}
            </View>
          )}
        </View>

        {isCreator ? (
          <View style={[styles.card, { backgroundColor: theme.surfaceAlt }]}>
            <Text variant="label" style={styles.label}>
              Name
            </Text>
            <TextInput
              value={name}
              onChangeText={setNameDraft}
              maxLength={NAME_MAX}
              style={[
                styles.input,
                { color: theme.text, borderColor: theme.border },
              ]}
              placeholderTextColor={theme.textSoft}
            />
            <Text variant="label" style={styles.label}>
              Description
            </Text>
            <TextInput
              value={description}
              onChangeText={setDescriptionDraft}
              maxLength={DESCRIPTION_MAX}
              multiline
              style={[
                styles.input,
                styles.multiline,
                { color: theme.text, borderColor: theme.border },
              ]}
              placeholder="What is this group for?"
              placeholderTextColor={theme.textSoft}
            />
            <Button
              title={updateGroup.isPending ? 'Saving…' : 'Save'}
              onPress={saveDetails}
              disabled={!canSave}
              loading={updateGroup.isPending}
            />
          </View>
        ) : (
          <View style={[styles.card, { backgroundColor: theme.surfaceAlt }]}>
            <Text style={[styles.groupName, { color: theme.text }]}>
              {name}
            </Text>
            {!!description && (
              <Text style={[styles.description, { color: theme.textMuted }]}>
                {description}
              </Text>
            )}
          </View>
        )}

        {isCreator && (
          <View style={[styles.card, { backgroundColor: theme.surfaceAlt }]}>
            <Text variant="label" style={styles.label}>
              Invite link
            </Text>
            {invite.isLoading ? (
              <LoadingState variant="list" count={1} />
            ) : invite.isError ? (
              <Text style={[styles.description, { color: theme.danger }]}>
                Couldn&apos;t load the invite link.
              </Text>
            ) : (
              <>
                <Text
                  style={[styles.description, { color: theme.textMuted }]}
                  numberOfLines={2}
                >
                  {linkOn && linkValue
                    ? linkValue
                    : 'The link is off. Turn it on to let people join with it.'}
                </Text>
                <View style={styles.actionRow}>
                  {linkOn && !!linkValue && (
                    <Button
                      title="Copy"
                      size="sm"
                      variant="secondary"
                      onPress={copyLink}
                    />
                  )}
                  <Button
                    title={linkOn ? 'Turn off' : 'Turn on'}
                    size="sm"
                    variant="secondary"
                    onPress={toggleLink}
                    loading={setInviteEnabled.isPending}
                  />
                  {linkOn && (
                    <Button
                      title="Reset"
                      size="sm"
                      variant="ghost"
                      onPress={confirmReset}
                      loading={resetInvite.isPending}
                    />
                  )}
                </View>
              </>
            )}
          </View>
        )}

        <View style={styles.membersHeader}>
          <Text variant="label" style={styles.label}>
            Members ({roster.length})
          </Text>
          {isCreator && (
            <Pressable
              onPress={() => router.push(`/(chat)/new?mode=group&addTo=${id}`)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Add members"
            >
              <Text
                style={[styles.addText, { color: colors.light.primary[500] }]}
              >
                Add
              </Text>
            </Pressable>
          )}
        </View>
        <View style={[styles.card, { backgroundColor: theme.surfaceAlt }]}>
          {roster.map((entry, i) => (
            <View
              key={entry.memberId}
              style={[
                styles.memberRow,
                i > 0 && {
                  borderTopColor: theme.border,
                  borderTopWidth: StyleSheet.hairlineWidth,
                },
              ]}
            >
              <Avatar
                uri={entry.avatarUrl}
                initials={initialsOf(entry.name)}
                size="md"
              />
              <View style={styles.memberInfo}>
                <Text style={[styles.memberName, { color: theme.text }]}>
                  {entry.name}
                  {entry.isYou ? ' (you)' : ''}
                </Text>
                {entry.memberId === createdById && (
                  <Text style={[styles.memberRole, { color: theme.textMuted }]}>
                    Creator
                  </Text>
                )}
              </View>
              {isCreator && !entry.isYou && (
                <Pressable
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${entry.name}`}
                  onPress={() => confirmRemove(entry.memberId, entry.name)}
                >
                  <Icon name="xmark" size={14} tintColor={theme.textMuted} />
                </Pressable>
              )}
            </View>
          ))}
        </View>

        {!isCreator && (
          <Button
            title="Leave group"
            variant="danger"
            onPress={confirmLeave}
            loading={leaveGroup.isPending}
          />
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
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 48,
    gap: 16,
  },
  header: {
    alignItems: 'center',
    gap: 12,
  },
  photoActions: {
    flexDirection: 'row',
    gap: 8,
  },
  card: {
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },
  label: {
    marginBottom: 2,
  },
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
  multiline: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  groupName: {
    fontSize: 18,
    fontWeight: '700',
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  membersHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  addText: {
    fontSize: 14,
    fontWeight: '700',
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  memberInfo: {
    flex: 1,
    gap: 2,
  },
  memberName: {
    fontSize: 15,
    fontWeight: '600',
  },
  memberRole: {
    fontSize: 12,
  },
  empty: {
    textAlign: 'center',
    marginTop: 40,
  },
})
