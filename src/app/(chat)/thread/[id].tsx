import { TextInput } from '@/components/ui/AppText'
import { FlashList, type FlashListRef } from '@shopify/flash-list'
import { useTheme } from '@/hooks/use-theme'
import { comingSoon } from '@/components/ui/comingSoon'
import { useRef, useState } from 'react'
import {
  KeyboardAvoidingView,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native'
import * as Clipboard from 'expo-clipboard'
import { router, useLocalSearchParams } from 'expo-router'
import { Icon } from '@/components/ui/Icon'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'

import { Avatar } from '@/components/ui/Avatar'
import { Text } from '@/components/ui/Text'
import { ActionSheet, ActionSheetAction } from '@/components/ui/ActionSheet'
import {
  MessageBubble,
  GroupMessageBubble,
  PinnedSessionBanner,
  HeaderMenu,
  DeleteMessageModal,
} from '@/components/chat'
import { useAuthStore } from '@/store'
import { pickImageFromCamera, pickImageFromLibrary } from '@/lib/imagePicker'
import { pickFileFromDevice } from '@/lib/filePicker'
import {
  formatVoiceDuration,
  useVoiceRecorder,
} from '@/lib/chat/useVoiceRecorder'
import { useUIStore } from '@/store/useUIStore'
import { useChatClient, useChatThread } from '@/lib/chat/useChat'
import { openImageViewer } from '@/components/ui/ImageViewer'
import { LoadingState } from '@/components/ui/ContentState'
import { colors } from '@/theme/colors'
import type { ChatMessage, CircleSession } from '@/types/chat'
import { initialsOf } from '@/lib/initials'

function messagePreview(message: ChatMessage): string {
  if (message.content) return message.content
  if (message.call)
    return `${message.call.kind === 'video' ? 'Video' : 'Audio'} call`
  if (message.voice) return 'Voice message'
  if (message.link) return message.link.title
  return ''
}

export default function ChatThreadScreen() {
  const theme = useTheme()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { client, userId } = useChatClient()
  const {
    thread,
    messages,
    loading,
    error,
    send,
    sendImage,
    remove,
    togglePin,
    typingNames,
    onKeystroke,
    sendFile,
  } = useChatThread(client, id, userId)
  const voice = useVoiceRecorder()
  // Every photo in the chat, so the viewer can swipe from one to the next.
  const chatPhotoMessages = messages.filter((m) => !!m.image)
  const chatPhotos = chatPhotoMessages.map((m) => m.image?.url ?? '')
  const openPhoto = (url: string) =>
    openImageViewer(chatPhotos, Math.max(0, chatPhotos.indexOf(url)), {
      onDelete: (i) => {
        const target = chatPhotoMessages[i]
        return target ? remove(target.id) : Promise.resolve()
      },
    })
  const showToast = useUIStore((s) => s.showToast)
  // Circle sessions have no chat endpoint; they are shown from the live-room API when wired.
  const session = undefined as CircleSession | undefined
  const insets = useSafeAreaInsets()
  const user = useAuthStore((s) => s.user)
  const isGroup = thread?.kind === 'group'

  const [draft, setDraft] = useState('')
  const [replyTarget, setReplyTarget] = useState<ChatMessage | null>(null)
  const [menuVisible, setMenuVisible] = useState(false)
  const [actionSheetMessage, setActionSheetMessage] =
    useState<ChatMessage | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ChatMessage | null>(null)
  const [bannerExpanded, setBannerExpanded] = useState(true)
  const [bannerDismissed, setBannerDismissed] = useState(false)
  const [attachMenuVisible, setAttachMenuVisible] = useState(false)
  const scrollRef = useRef<FlashListRef<ChatMessage>>(null)

  if (!thread) {
    return (
      <SafeAreaView
        style={[
          styles.safeArea,
          { backgroundColor: theme.bg },
          { backgroundColor: theme.bg },
        ]}
        edges={['top']}
      >
        {loading ? (
          <LoadingState variant="list" count={2} />
        ) : (
          <Text style={[styles.emptyRoute, { color: theme.textMuted }]}>
            {error
              ? "Couldn't open this conversation. Check your connection."
              : 'This conversation is no longer available.'}
          </Text>
        )}
      </SafeAreaView>
    )
  }

  const handleAttach = () => setAttachMenuVisible(true)

  const toggleVoice = async () => {
    try {
      if (voice.isRecording) {
        const uri = await voice.stop()
        if (!uri) return
        const sending = sendFile({
          uri,
          name: `Voice note ${new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}.m4a`,
          mimeType: 'audio/mp4',
        })
        setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50)
        await sending
        return
      }
      const result = await voice.start()
      if (result === 'denied') {
        showToast(
          'Allow microphone access in Settings to record voice notes.',
          'error',
        )
      }
    } catch (e) {
      showToast(
        e instanceof Error && e.message
          ? `Couldn't record: ${e.message}`
          : "Couldn't record. Try again.",
        'error',
      )
    }
  }

  const cancelVoice = () => {
    void voice.stop()
  }

  const attachFrom = async (source: 'photo' | 'camera' | 'file') => {
    setAttachMenuVisible(false)
    const scrollToLatest = () =>
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50)
    try {
      if (source === 'file') {
        const picked = await pickFileFromDevice()
        if (picked.status !== 'success') return
        scrollToLatest()
        await sendFile(picked)
        return
      }
      const picked =
        source === 'photo'
          ? await pickImageFromLibrary()
          : await pickImageFromCamera()
      if (picked.status === 'denied') {
        showToast(
          source === 'photo'
            ? 'Allow photo access in Settings to send photos.'
            : 'Allow camera access in Settings to take photos.',
          'error',
        )
        return
      }
      if (picked.status !== 'success') return
      // The photo shows in the list at once; the upload finishes in the background.
      const sending = sendImage(picked.uri)
      scrollToLatest()
      await sending
    } catch (e) {
      showToast(
        e instanceof Error && e.message
          ? `Couldn't send: ${e.message}`
          : "Couldn't send. Try again.",
        'error',
      )
    }
  }

  const attachActions: ActionSheetAction[] = [
    { label: 'Photo library', onPress: () => void attachFrom('photo') },
    { label: 'Camera', onPress: () => void attachFrom('camera') },
    { label: 'File or audio', onPress: () => void attachFrom('file') },
  ]

  const handleSend = () => {
    const text = draft.trim()
    if (!text) return
    send(text, replyTarget?.id)
      .then(() => {
        setDraft('')
        setReplyTarget(null)
        setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50)
      })
      .catch(() => showToast("Message didn't send. Try again.", 'error'))
  }

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y
    setBannerExpanded(y < 24)
  }

  const actionSheetActions: ActionSheetAction[] = actionSheetMessage
    ? [
        { label: 'Reply', onPress: () => setReplyTarget(actionSheetMessage) },
        {
          label: 'Copy Text',
          onPress: () => {
            const text = messagePreview(actionSheetMessage)
            if (text) Clipboard.setStringAsync(text)
          },
        },
        {
          label: 'Pin Message',
          onPress: () =>
            togglePin(actionSheetMessage).catch(() =>
              showToast("Couldn't update the pin.", 'error'),
            ),
        },
        {
          label: 'Delete Message',
          destructive: true,
          onPress: () => setDeleteTarget(actionSheetMessage),
        },
      ]
    : []

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: theme.bg },
        { backgroundColor: theme.bg },
      ]}
      edges={['top']}
    >
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <Pressable
          style={[
            styles.iconButton,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
          onPress={() => router.back()}
          hitSlop={8}
        >
          <Icon name="chevron.left" size={18} tintColor={theme.text} />
        </Pressable>

        <Pressable
          style={styles.headerIdentity}
          onPress={() => router.push(`/(chat)/profile/${thread.id}`)}
        >
          {isGroup && thread.memberAvatars ? (
            <View style={styles.headerAvatarStack}>
              {thread.memberAvatars.slice(0, 2).map((uri, i) => (
                <Avatar
                  key={uri + i}
                  uri={uri}
                  size="xs"
                  style={[
                    [styles.headerStackAvatar, { borderColor: theme.bg }],
                    i > 0 && styles.headerStackAvatarOverlap,
                  ]}
                />
              ))}
              {thread.isOnline && (
                <View
                  style={[
                    styles.headerOnlineDot,
                    { backgroundColor: theme.success, borderColor: theme.bg },
                  ]}
                />
              )}
            </View>
          ) : (
            <Avatar
              uri={thread.avatarUrl}
              initials={initialsOf(thread.title)}
              size="sm"
            />
          )}
          <View>
            <View style={styles.headerNameRow}>
              <Text style={[styles.headerName, { color: theme.text }]}>
                {thread.title}
              </Text>
              {!isGroup && thread.isOnline && (
                <View
                  style={[
                    styles.onlinePill,
                    { backgroundColor: theme.successSoft },
                  ]}
                >
                  <Text
                    style={[styles.onlinePillText, { color: theme.success }]}
                  >
                    Online
                  </Text>
                </View>
              )}
            </View>
            {isGroup ? (
              <Text style={[styles.headerHandle, { color: theme.textMuted }]}>
                {thread.memberCount} People ·{' '}
                <Text
                  style={[styles.headerHandleActive, { color: theme.success }]}
                >
                  {thread.activeCount} Active
                </Text>
              </Text>
            ) : (
              !!thread.handle && (
                <Text style={[styles.headerHandle, { color: theme.textMuted }]}>
                  {thread.handle}
                </Text>
              )
            )}
          </View>
        </Pressable>

        {isGroup ? (
          <View
            style={[
              styles.headerCallButtons,
              { backgroundColor: theme.surface },
              { backgroundColor: theme.surface },
            ]}
          >
            <Pressable
              style={styles.headerCallButton}
              onPress={() =>
                router.push(`/(chat)/call/${thread.id}?kind=video`)
              }
            >
              <Icon name="video.fill" size={15} tintColor={theme.text} />
            </Pressable>
            <Pressable
              style={styles.headerCallButton}
              onPress={() =>
                router.push(`/(chat)/call/${thread.id}?kind=audio`)
              }
            >
              <Icon name="phone.fill" size={15} tintColor={theme.text} />
            </Pressable>
          </View>
        ) : (
          <Pressable
            style={[
              styles.iconButton,
              { backgroundColor: theme.surface },
              { backgroundColor: theme.surface },
            ]}
            onPress={() => setMenuVisible(true)}
            hitSlop={8}
          >
            <Icon name="ellipsis" size={18} tintColor={theme.text} />
          </Pressable>
        )}
      </View>

      {isGroup && session && !bannerDismissed && (
        <PinnedSessionBanner
          session={session}
          expanded={bannerExpanded}
          onClose={() => setBannerDismissed(true)}
          onPress={() => router.push(`/(chat)/session/${thread.id}`)}
          onGoing={() => {}}
          onAddToCalendar={() => {}}
          onJoin={() => router.push(`/(chat)/call/${thread.id}?kind=audio`)}
        />
      )}

      <KeyboardAvoidingView
        style={styles.flex}
        // Android runs edge-to-edge, so adjustResize no longer shrinks the window; 'height' lifts the composer.
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        {messages.length === 0 ? (
          <View style={styles.emptyBody}>
            <Text style={styles.emptyWave}>👋</Text>
            <Text style={[styles.emptyName, { color: theme.text }]}>
              {thread.title}
            </Text>
            <Text style={[styles.emptyCaption, { color: theme.textMuted }]}>
              Say Hai, to start your conversation with{' '}
              {thread.title.split(' ')[0]}.
            </Text>
          </View>
        ) : (
          <FlashList
            ref={scrollRef}
            data={messages}
            keyExtractor={(message) => message.id}
            renderItem={({ item: message }) =>
              isGroup ? (
                <GroupMessageBubble
                  message={message}
                  onOpenImage={openPhoto}
                  onLongPress={() => setActionSheetMessage(message)}
                  onPressCall={() =>
                    router.push(
                      `/(chat)/call/${thread.id}?kind=${message.call?.kind ?? 'audio'}`,
                    )
                  }
                  onPressMore={() => setActionSheetMessage(message)}
                />
              ) : (
                <MessageBubble
                  message={message}
                  onOpenImage={openPhoto}
                  onLongPress={() => setActionSheetMessage(message)}
                />
              )
            }
            contentContainerStyle={styles.messagesContent}
            showsVerticalScrollIndicator={false}
            onScroll={isGroup ? handleScroll : undefined}
            scrollEventThrottle={16}
            onContentSizeChange={
              isGroup
                ? undefined
                : () => scrollRef.current?.scrollToEnd({ animated: false })
            }
          />
        )}

        {!!replyTarget && (
          <View
            style={[
              styles.replyPreview,
              { backgroundColor: theme.surfaceAlt },
              { backgroundColor: theme.surfaceAlt },
            ]}
          >
            <View style={styles.replyPreviewBar} />
            <Text
              style={[styles.replyPreviewText, { color: theme.textMuted }]}
              numberOfLines={1}
            >
              {messagePreview(replyTarget)}
            </Text>
            <Pressable onPress={() => setReplyTarget(null)} hitSlop={8}>
              <Icon name="xmark" size={14} tintColor={theme.textSoft} />
            </Pressable>
          </View>
        )}

        {typingNames.length > 0 && (
          <Text style={[styles.typingLabel, { color: theme.textMuted }]}>
            {typingNames.length === 1
              ? `${typingNames[0]} is typing…`
              : `${typingNames.length} people are typing…`}
          </Text>
        )}
        {voice.isRecording ? (
          <View style={styles.composer}>
            <Pressable
              style={styles.attachButton}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="Cancel recording"
              onPress={cancelVoice}
            >
              <Icon name="xmark" size={18} tintColor={theme.text} />
            </Pressable>
            <View
              style={[styles.inputField, { backgroundColor: theme.surface }]}
            >
              <Icon name="mic.fill" size={16} tintColor="#E5484D" />
              <Text style={[styles.recordingTime, { color: theme.text }]}>
                Recording {formatVoiceDuration(voice.durationMs)}
              </Text>
            </View>
            <Pressable
              style={styles.sendButton}
              accessibilityRole="button"
              accessibilityLabel="Send voice note"
              onPress={() => void toggleVoice()}
            >
              <Icon
                name="paperplane.fill"
                size={16}
                tintColor={colors.light.neutral.white}
              />
            </Pressable>
          </View>
        ) : (
          <View style={styles.composer}>
            <Pressable
              style={styles.attachButton}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="Attach photo"
              onPress={() => void handleAttach()}
            >
              <Icon name="plus" size={18} tintColor={theme.text} />
            </Pressable>
            <View
              style={[
                styles.inputField,
                { backgroundColor: theme.surface },
                { backgroundColor: theme.surface },
              ]}
            >
              <TextInput
                value={draft}
                onChangeText={(text) => {
                  setDraft(text)
                  onKeystroke()
                }}
                placeholder={
                  messages.length === 0 ? 'Hello' : 'Write message here'
                }
                placeholderTextColor={theme.textSoft}
                style={[styles.input, { color: theme.text }]}
                multiline
              />
              <Icon name="face.smiling" size={18} tintColor={theme.textSoft} />
            </View>
            {!draft.trim() && (
              <Pressable
                style={styles.attachButton}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel="Record voice note"
                onPress={() => void toggleVoice()}
              >
                <Icon name="mic.fill" size={18} tintColor={theme.text} />
              </Pressable>
            )}
            <Pressable style={styles.sendButton} onPress={handleSend}>
              <Icon
                name="paperplane.fill"
                size={16}
                tintColor={colors.light.neutral.white}
              />
            </Pressable>
          </View>
        )}
      </KeyboardAvoidingView>

      {!isGroup && (
        <HeaderMenu
          visible={menuVisible}
          onClose={() => setMenuVisible(false)}
          topOffset={insets.top + 56}
          items={[
            {
              icon: 'eye',
              label: 'View info',
              onPress: () => router.push(`/(chat)/profile/${thread.id}`),
            },
            {
              icon: 'video',
              label: 'Video call',
              onPress: () =>
                router.push(`/(chat)/call/${thread.id}?kind=video`),
            },
            {
              icon: 'phone',
              label: 'Audio call',
              onPress: () =>
                router.push(`/(chat)/call/${thread.id}?kind=audio`),
            },
            {
              icon: 'trash',
              label: 'Delete chat',
              destructive: true,
              onPress: () => router.replace('/chat'),
            },
          ]}
        />
      )}

      <ActionSheet
        visible={!!actionSheetMessage}
        onClose={() => setActionSheetMessage(null)}
        actions={actionSheetActions}
      />

      <ActionSheet
        visible={attachMenuVisible}
        onClose={() => setAttachMenuVisible(false)}
        actions={attachActions}
      />

      {!!deleteTarget && (
        <DeleteMessageModal
          visible={!!deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onConfirm={() => {
            remove(deleteTarget.id).catch(() =>
              showToast("Couldn't delete that message.", 'error'),
            )
            setDeleteTarget(null)
          }}
          authorName={
            deleteTarget.fromMe
              ? (user?.displayName ?? 'You')
              : (deleteTarget.senderName ?? thread.title)
          }
          authorAvatarUrl={
            deleteTarget.fromMe
              ? user?.avatarUrl
              : (deleteTarget.senderAvatarUrl ?? thread.avatarUrl)
          }
          timeLabel={deleteTarget.time ?? ''}
          preview={messagePreview(deleteTarget)}
        />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  emptyRoute: {
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerIdentity: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerAvatarStack: {
    flexDirection: 'row',
    width: 44,
    position: 'relative',
  },
  headerStackAvatar: {
    borderWidth: 2,
  },
  headerStackAvatarOverlap: {
    marginLeft: -10,
  },
  headerOnlineDot: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
  },
  headerNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerName: {
    fontSize: 15,
    fontWeight: '700',
  },
  onlinePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  onlinePillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  headerHandle: {
    fontSize: 12,
  },
  headerHandleActive: {
    fontWeight: '600',
  },
  headerCallButtons: {
    flexDirection: 'row',
    gap: 6,
    borderRadius: 999,
    padding: 4,
  },
  headerCallButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  messagesContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 16,
  },
  emptyBody: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  emptyWave: {
    fontSize: 28,
    marginBottom: 8,
  },
  emptyName: {
    fontSize: 18,
    fontWeight: '800',
  },
  emptyCaption: {
    fontSize: 13,
    marginTop: 4,
  },
  replyPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 10,
    borderRadius: 12,
  },
  replyPreviewBar: {
    width: 3,
    height: 18,
    borderRadius: 2,
    backgroundColor: colors.light.primary[400],
  },
  replyPreviewText: {
    flex: 1,
    fontSize: 13,
  },
  typingLabel: {
    paddingHorizontal: 16,
    paddingBottom: 4,
    fontSize: 13,
  },
  recordingTime: {
    fontSize: 15,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 20,
  },
  attachButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputField: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    maxHeight: 100,
  },
  input: {
    flex: 1,
    fontSize: 15,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.light.primary[500],
    alignItems: 'center',
    justifyContent: 'center',
  },
})
