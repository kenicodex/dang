import { useState } from 'react'
import { useTheme } from '@/hooks/use-theme'
import { router, useLocalSearchParams } from 'expo-router'
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native'
import { Icon } from '@/components/ui/Icon'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'

import { Badge } from '@/components/ui/Badge'
import { Text } from '@/components/ui/Text'
import { ActionSheet } from '@/components/ui/ActionSheet'
import { STATUS_META } from '@/components/support/support.data'
import { useSupportStore } from '@/store/useSupportStore'
import { colors } from '@/theme/colors'

export default function SupportChatScreen() {
  const theme = useTheme()
  const { id } = useLocalSearchParams<{ id: string }>()
  const request = useSupportStore((s) => s.requests.find((r) => r.id === id))
  const sendMessage = useSupportStore((s) => s.sendMessage)
  const resolveRequest = useSupportStore((s) => s.resolveRequest)
  const reopenRequest = useSupportStore((s) => s.reopenRequest)
  const insets = useSafeAreaInsets()

  const [draft, setDraft] = useState('')
  const [menuVisible, setMenuVisible] = useState(false)

  if (!request) {
    return (
      <SafeAreaView
        style={[
          styles.safeArea,
          { backgroundColor: theme.bg },
          { backgroundColor: theme.bg },
        ]}
        edges={['top']}
      >
        <Text style={[styles.empty, { color: theme.textMuted }]}>
          This conversation is no longer available.
        </Text>
      </SafeAreaView>
    )
  }

  const status = STATUS_META[request.status]
  const isResolved = request.status === 'resolved'

  const handleSend = () => {
    if (!draft.trim()) return
    sendMessage(request.id, draft.trim())
    setDraft('')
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
      <View style={styles.header}>
        <Pressable
          style={[
            styles.backButton,
            { backgroundColor: theme.surfaceAlt },
            { backgroundColor: theme.surfaceAlt },
          ]}
          onPress={() => router.back()}
          hitSlop={8}
        >
          <Icon name="chevron.left" size={18} tintColor={theme.text} />
        </Pressable>
        <View style={styles.headerAvatar}>
          <Icon
            name="headphones"
            size={16}
            tintColor={colors.light.primary[600]}
          />
        </View>
        <View style={styles.headerText}>
          <Text style={[styles.headerName, { color: theme.text }]}>
            Support Team
          </Text>
          <View style={styles.onlineRow}>
            <View
              style={[styles.onlineDot, { backgroundColor: theme.success }]}
            />
            <Text style={[styles.onlineText, { color: theme.success }]}>
              Online
            </Text>
          </View>
        </View>
        <Pressable
          style={styles.moreButton}
          onPress={() => setMenuVisible(true)}
          hitSlop={8}
        >
          <Icon name="ellipsis" size={18} tintColor={theme.text} />
        </Pressable>
      </View>

      <View
        style={[
          styles.subjectBar,
          { backgroundColor: theme.surfaceAlt },
          { backgroundColor: theme.surfaceAlt },
        ]}
      >
        <View style={styles.subjectText}>
          <Text
            style={[styles.subjectTitle, { color: theme.text }]}
            numberOfLines={1}
          >
            {request.subject}
          </Text>
          <Text style={[styles.subjectId, { color: theme.textSoft }]}>
            #{request.id}
          </Text>
        </View>
        <Badge label={status.label} tone={status.tone} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 12 : 0}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.messages}
          showsVerticalScrollIndicator={false}
        >
          <Text style={[styles.dateDivider, { color: theme.textSoft }]}>
            {request.submittedAt.split(',')[0]}
          </Text>

          {request.messages.map((message) => (
            <View
              key={message.id}
              style={[
                styles.bubbleRow,
                message.fromSupport
                  ? styles.bubbleRowLeft
                  : styles.bubbleRowRight,
              ]}
            >
              <View
                style={[
                  styles.bubble,
                  message.fromSupport
                    ? [
                        styles.bubbleSupport,
                        {
                          backgroundColor: theme.surface,
                          borderColor: theme.border,
                        },
                      ]
                    : styles.bubbleUser,
                ]}
              >
                <Text
                  style={
                    message.fromSupport
                      ? [styles.bubbleTextSupport, { color: theme.text }]
                      : styles.bubbleTextUser
                  }
                >
                  {message.content}
                </Text>
              </View>
              <View
                style={
                  message.fromSupport ? styles.metaRowLeft : styles.metaRowRight
                }
              >
                <Text style={[styles.metaTime, { color: theme.textSoft }]}>
                  {message.time}
                </Text>
                {!message.fromSupport && (
                  <>
                    <Icon
                      name="checkmark"
                      size={10}
                      tintColor={colors.light.primary[400]}
                    />
                    <Text style={[styles.metaSent, { color: theme.textSoft }]}>
                      Sent
                    </Text>
                  </>
                )}
              </View>
            </View>
          ))}

          {isResolved && (
            <View
              style={[
                [styles.feedbackCard, { borderColor: theme.border }],
                { backgroundColor: theme.surface },
                { backgroundColor: theme.surface },
              ]}
            >
              <Text style={[styles.feedbackTitle, { color: theme.text }]}>
                Was Your Issue Resolved?
              </Text>
              <Text
                style={[styles.feedbackSubtitle, { color: theme.textMuted }]}
              >
                Your feedback helps us improve
              </Text>
              <View style={styles.feedbackRow}>
                <Pressable
                  style={[styles.feedbackButton, styles.feedbackButtonYes]}
                  accessibilityRole="button"
                  accessibilityLabel="Yes, the issue is resolved"
                  onPress={() => resolveRequest(request.id, true)}
                >
                  <Icon
                    name="hand.thumbsup"
                    size={16}
                    tintColor={theme.success}
                  />
                  <Text
                    style={[
                      styles.feedbackButtonText,
                      { color: theme.success },
                    ]}
                  >
                    Yes
                  </Text>
                </Pressable>
                <Pressable
                  style={[styles.feedbackButton, styles.feedbackButtonNo]}
                  onPress={() => resolveRequest(request.id, false)}
                >
                  <Icon
                    name="hand.thumbsdown"
                    size={16}
                    tintColor={theme.danger}
                  />
                  <Text
                    style={[styles.feedbackButtonText, { color: theme.danger }]}
                  >
                    No
                  </Text>
                </Pressable>
              </View>
              <Pressable
                style={styles.reopenRow}
                onPress={() => reopenRequest(request.id)}
              >
                <Icon
                  name="arrow.clockwise"
                  size={13}
                  tintColor={colors.light.primary[600]}
                />
                <Text style={styles.reopenText}>Reopen Issue</Text>
              </Pressable>
            </View>
          )}
        </ScrollView>

        {!isResolved && (
          <View
            style={[
              [styles.composer, { borderTopColor: theme.border }],
              { backgroundColor: theme.bg },
              { paddingBottom: insets.bottom + 10 },
            ]}
          >
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Type a message..."
              placeholderTextColor={theme.textSoft}
              style={[
                [styles.composerInput, { color: theme.text }],
                { backgroundColor: theme.surfaceAlt },
                { backgroundColor: theme.surfaceAlt },
              ]}
              multiline
            />
            <Pressable
              style={[
                styles.sendButton,
                !draft.trim() && styles.sendButtonDisabled,
              ]}
              disabled={!draft.trim()}
              onPress={handleSend}
            >
              <Icon
                name="paperplane.fill"
                size={16}
                tintColor={colors.light.neutral.white}
              />
            </Pressable>
          </View>
        )}
      </KeyboardAvoidingView>

      <ActionSheet
        visible={menuVisible}
        onClose={() => setMenuVisible(false)}
        actions={[
          {
            label: 'View request details',
            onPress: () => router.push(`/(account)/help/request/${request.id}`),
          },
        ]}
      />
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 10,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.light.primary[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  headerName: {
    fontSize: 15,
    fontWeight: '700',
  },
  onlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  onlineText: {
    fontSize: 12,
    fontWeight: '600',
  },
  moreButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subjectBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  subjectText: {
    flex: 1,
  },
  subjectTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  subjectId: {
    fontSize: 12,
  },
  messages: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
    gap: 14,
  },
  dateDivider: {
    alignSelf: 'center',
    fontSize: 12,
    marginBottom: 4,
  },
  bubbleRow: {
    maxWidth: '82%',
  },
  bubbleRowLeft: {
    alignSelf: 'flex-start',
    alignItems: 'flex-start',
  },
  bubbleRowRight: {
    alignSelf: 'flex-end',
    alignItems: 'flex-end',
  },
  bubble: {
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  bubbleSupport: {
    borderWidth: 1,
    borderBottomLeftRadius: 4,
  },
  bubbleUser: {
    backgroundColor: colors.light.primary[500],
    borderBottomRightRadius: 4,
  },
  bubbleTextSupport: {
    fontSize: 14,
    lineHeight: 20,
  },
  bubbleTextUser: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.light.neutral.white,
    fontWeight: '600',
  },
  metaRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
    paddingLeft: 4,
  },
  metaRowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
    paddingRight: 4,
  },
  metaTime: {
    fontSize: 11,
  },
  metaSent: {
    fontSize: 11,
  },
  feedbackCard: {
    marginTop: 10,
    borderWidth: 1,
    borderRadius: 18,
    padding: 18,
    alignItems: 'center',
  },
  feedbackTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  feedbackSubtitle: {
    fontSize: 12,
    marginBottom: 16,
  },
  feedbackRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  feedbackButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1.5,
  },
  feedbackButtonYes: {
    borderColor: colors.light.semantic.success,
  },
  feedbackButtonNo: {
    borderColor: colors.light.semantic.error,
  },
  feedbackButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
  reopenRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  reopenText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.light.primary[600],
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  composerInput: {
    flex: 1,
    maxHeight: 100,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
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
  sendButtonDisabled: {
    opacity: 0.4,
  },
  empty: {
    textAlign: 'center',
    marginTop: 40,
    paddingHorizontal: 20,
  },
})
