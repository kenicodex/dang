import { openImageViewer } from '@/components/ui/ImageViewer'
import { MessageBody } from '@/components/chat/MessageBubble'
import { memo } from 'react'
import { useTheme } from '@/hooks/use-theme'
import { Pressable, StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'
import { Icon } from '@/components/ui/Icon'
import { router } from 'expo-router'

import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Text } from '@/components/ui/Text'
import { useAuthStore } from '@/store/useAuthStore'
import { colors } from '@/theme/colors'
import type { ChatMessage } from '@/types/chat'
import { initialsOf } from '@/lib/initials'

interface GroupMessageBubbleProps {
  message: ChatMessage
  onLongPress?: () => void
  /** Opens the photo viewer on the tapped photo. Defaults to viewing just that photo. */
  onOpenImage?: (url: string) => void
  onPressCall?: () => void
  onPressMore?: () => void
}

function GroupMessageBubbleBase({
  message,
  onLongPress,
  onOpenImage,
  onPressCall,
  onPressMore,
}: GroupMessageBubbleProps) {
  const theme = useTheme()
  const user = useAuthStore((s) => s.user)
  if (message.kind === 'divider') {
    return (
      <View style={styles.dividerRow}>
        <View style={styles.dividerLine} />
        <Text style={[styles.dividerText, { color: theme.danger }]}>
          {message.content}
        </Text>
        <View style={styles.dividerLine} />
      </View>
    )
  }

  const fromMe = message.fromMe
  const name = fromMe ? 'You' : (message.senderName ?? '')
  const avatarUrl = fromMe ? user?.avatarUrl : message.senderAvatarUrl

  return (
    <View>
      {!!message.dateLabel && (
        <Text style={[styles.dateLabel, { color: theme.textSoft }]}>
          {message.dateLabel}
        </Text>
      )}

      <View style={[styles.row, fromMe && styles.rowReverse]}>
        {fromMe || !message.senderId ? (
          <Avatar uri={avatarUrl} initials={initialsOf(name)} size="xs" />
        ) : (
          <Pressable
            onPress={() =>
              router.push(`/(community)/profile/${message.senderId}`)
            }
            accessibilityRole="button"
            accessibilityLabel={`View ${name}'s profile`}
          >
            <Avatar uri={avatarUrl} initials={initialsOf(name)} size="xs" />
          </Pressable>
        )}

        <View style={[styles.column, fromMe && styles.columnEnd]}>
          <View style={[styles.headerRow, fromMe && styles.headerRowReverse]}>
            <Text style={[styles.senderName, { color: theme.text }]}>
              {name}
            </Text>
            {!!message.senderRole && (
              <Badge label={message.senderRole} tone="info" />
            )}
            <Text style={[styles.time, { color: theme.textSoft }]}>
              {message.time}
            </Text>
            {!!message.status && (
              <Icon name="checkmark" size={11} tintColor={theme.success} />
            )}
          </View>

          <Pressable onLongPress={onLongPress} delayLongPress={350}>
            {message.kind === 'text' && (
              <View
                style={[
                  styles.bubble,
                  fromMe
                    ? styles.bubbleMe
                    : [
                        styles.bubbleThem,
                        { backgroundColor: theme.surfaceAlt },
                      ],
                ]}
              >
                {!!message.quoted && (
                  <View
                    style={[styles.quoteBlock, { backgroundColor: theme.bg }]}
                  >
                    <View style={styles.quoteBar} />
                    <Text
                      style={[styles.quoteText, { color: theme.textMuted }]}
                      numberOfLines={1}
                    >
                      {message.quoted}
                    </Text>
                  </View>
                )}
                {!!message.image && (
                  <Pressable
                    accessibilityRole="image"
                    accessibilityLabel="Open photo"
                    onPress={() =>
                      onOpenImage
                        ? onOpenImage(message.image!.url)
                        : openImageViewer([message.image!.url])
                    }
                  >
                    <Image
                      source={{ uri: message.image.url }}
                      style={styles.photo}
                      contentFit="cover"
                      accessibilityLabel="Photo"
                    />
                  </Pressable>
                )}
                {(!!message.content || !!message.deleted) && (
                  <Text
                    style={
                      fromMe
                        ? styles.bubbleTextMe
                        : [styles.bubbleTextThem, { color: theme.textAlt }]
                    }
                  >
                    {message.deleted ? (
                      <Text style={styles.deletedText}>
                        This message was deleted
                      </Text>
                    ) : (
                      message.content
                    )}
                  </Text>
                )}
              </View>
            )}
            {message.kind === 'call' && (
              <CallBubble
                message={message}
                onPressCall={onPressCall}
                onPressMore={onPressMore}
              />
            )}
            <MessageBody message={message} />
          </Pressable>

          {!!message.reactions?.length && (
            <View
              style={[styles.reactionsRow, fromMe && styles.reactionsRowEnd]}
            >
              {message.reactions.map((r) => (
                <View
                  key={r.emoji}
                  style={[
                    styles.reactionPill,
                    { backgroundColor: theme.surfaceAlt },
                    { backgroundColor: theme.surfaceAlt },
                  ]}
                >
                  <Text style={styles.reactionEmoji}>{r.emoji}</Text>
                  <Text
                    style={[styles.reactionCount, { color: theme.textMuted }]}
                  >
                    {r.count}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </View>
    </View>
  )
}

function CallBubble({
  message,
  onPressCall,
  onPressMore,
}: {
  message: ChatMessage
  onPressCall?: () => void
  onPressMore?: () => void
}) {
  const theme = useTheme()
  const call = message.call!
  const title = call.ongoing
    ? `Ongoing ${call.kind === 'video' ? 'Video' : 'Audio'} Call`
    : call.missed
      ? `Missed ${call.kind === 'video' ? 'Video' : 'Audio'} Call`
      : `${call.kind === 'video' ? 'Video' : 'Audio'} Call Ended`

  return (
    <View style={styles.callRow}>
      <Pressable
        style={[
          styles.callBubble,
          { backgroundColor: theme.surfaceAlt },
          call.ongoing && styles.callBubbleOngoing,
        ]}
        onPress={call.ongoing ? onPressCall : undefined}
      >
        <View
          style={[
            [styles.callIconCircle, { backgroundColor: theme.surface }],
            call.ongoing && styles.callIconCircleOngoing,
          ]}
        >
          <Icon
            name={call.kind === 'video' ? 'video.fill' : 'phone.fill'}
            size={16}
            tintColor={call.ongoing ? colors.light.neutral.white : theme.text}
          />
        </View>
        <View>
          <Text
            style={
              call.ongoing
                ? styles.callTitleLight
                : [styles.callTitleDark, { color: theme.text }]
            }
          >
            {title}
          </Text>
          <Text
            style={
              call.ongoing
                ? styles.callSubtitleLight
                : [styles.callSubtitleDark, { color: theme.textMuted }]
            }
          >
            {call.duration}
          </Text>
        </View>
      </Pressable>
      <Pressable style={styles.callMenu} onPress={onPressMore} hitSlop={8}>
        <Icon name="ellipsis" size={16} tintColor={theme.textSoft} />
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  photo: {
    width: 220,
    height: 220,
    borderRadius: 12,
    marginBottom: 6,
  },
  dateLabel: {
    textAlign: 'center',
    fontSize: 12,
    marginVertical: 12,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 16,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(239,68,68,0.3)',
  },
  dividerText: {
    fontSize: 12,
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  rowReverse: {
    flexDirection: 'row-reverse',
  },
  column: {
    flex: 1,
    alignItems: 'flex-start',
  },
  columnEnd: {
    alignItems: 'flex-end',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  headerRowReverse: {
    flexDirection: 'row-reverse',
  },
  senderName: {
    fontSize: 13,
    fontWeight: '700',
  },
  time: {
    fontSize: 11,
  },
  bubble: {
    maxWidth: 280,
    borderRadius: 16,
    padding: 12,
  },
  bubbleMe: {
    backgroundColor: colors.light.primary[500],
    borderBottomRightRadius: 4,
  },
  bubbleThem: {
    borderBottomLeftRadius: 4,
  },
  bubbleTextMe: {
    fontSize: 14,
    color: colors.light.neutral.white,
    lineHeight: 20,
  },
  bubbleTextThem: {
    fontSize: 14,
    lineHeight: 20,
  },
  quoteBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 6,
  },
  quoteBar: {
    width: 3,
    alignSelf: 'stretch',
    borderRadius: 2,
    backgroundColor: '#9CA3AF',
  },
  quoteText: { flex: 1, fontSize: 13 },
  deletedText: {
    fontStyle: 'italic',
    opacity: 0.6,
  },
  reactionsRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 8,
  },
  reactionsRowEnd: {
    justifyContent: 'flex-end',
  },
  reactionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  reactionEmoji: {
    fontSize: 12,
  },
  reactionCount: {
    fontSize: 11,
    fontWeight: '600',
  },
  callRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  callBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    padding: 12,
    minWidth: 220,
  },
  callBubbleOngoing: {
    backgroundColor: colors.light.primary[500],
  },
  callIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  callIconCircleOngoing: {
    backgroundColor: colors.light.primary[600],
  },
  callTitleDark: {
    fontSize: 14,
    fontWeight: '700',
  },
  callSubtitleDark: {
    fontSize: 12,
    marginTop: 1,
  },
  callTitleLight: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.light.neutral.white,
  },
  callSubtitleLight: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 1,
  },
  callMenu: {
    padding: 4,
  },
})

export const GroupMessageBubble = memo(GroupMessageBubbleBase)
