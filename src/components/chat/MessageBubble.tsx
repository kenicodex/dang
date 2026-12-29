import { AudioBubble } from '@/components/chat/AudioBubble'
import { openImageViewer } from '@/components/ui/ImageViewer'
import { memo } from 'react'
import { useTheme } from '@/hooks/use-theme'
import { Image } from 'expo-image'
import {
  ActivityIndicator,
  Linking,
  Pressable,
  StyleSheet,
  View,
} from 'react-native'
import { Icon } from '@/components/ui/Icon'

import { Text } from '@/components/ui/Text'
import { colors } from '@/theme/colors'
import type { ChatMessage } from '@/types/chat'

interface MessageBubbleProps {
  message: ChatMessage
  onLongPress?: () => void
  /** Opens the photo viewer on the tapped photo. Defaults to viewing just that photo. */
  onOpenImage?: (url: string) => void
}

const WAVEFORM_HEIGHTS = [
  6, 12, 18, 10, 20, 8, 16, 22, 12, 6, 14, 20, 10, 18, 8, 16, 12, 20, 6, 14,
]

function MessageBubbleBase({
  message,
  onLongPress,
  onOpenImage,
}: MessageBubbleProps) {
  const theme = useTheme()
  if (message.kind === 'divider') {
    return (
      <View style={styles.dividerRow}>
        <View style={[styles.dividerLine, styles.dividerLineDanger]} />
        <Text style={[styles.dividerTextDanger, { color: theme.danger }]}>
          {message.content}
        </Text>
        <View style={[styles.dividerLine, styles.dividerLineDanger]} />
      </View>
    )
  }

  return (
    <View>
      {!!message.dateLabel && (
        <Text style={[styles.dateLabel, { color: theme.textSoft }]}>
          {message.dateLabel}
        </Text>
      )}

      <View
        style={[styles.row, message.fromMe ? styles.rowMe : styles.rowThem]}
      >
        {message.kind === 'call' && !message.fromMe && (
          <CallBubbleGutter kind="menu-right" />
        )}

        <Pressable
          onLongPress={onLongPress}
          delayLongPress={350}
          style={styles.pressableWrap}
        >
          {message.isPinned && (
            <View
              style={message.fromMe ? styles.pinBadgeMe : styles.pinBadgeThem}
            >
              <Icon
                name="pin.fill"
                size={9}
                tintColor={colors.light.neutral.white}
              />
            </View>
          )}
          {message.kind === 'text' && (
            <TextBubble message={message} onOpenImage={onOpenImage} />
          )}
          {message.kind === 'call' && <CallBubble message={message} />}
          {message.kind === 'voice' && <VoiceBubble message={message} />}
          {message.kind === 'link' && <LinkBubble message={message} />}
          {message.kind === 'file' && message.file && (
            <FileBubble message={message} />
          )}
          {message.kind === 'text' && !!message.link && (
            <LinkCard link={message.link} fromMe={message.fromMe} />
          )}
        </Pressable>

        {message.kind === 'call' && message.fromMe && (
          <CallBubbleGutter kind="menu-left" />
        )}
      </View>
    </View>
  )
}

function CallBubbleGutter({ kind }: { kind: 'menu-left' | 'menu-right' }) {
  const theme = useTheme()
  return (
    <View style={kind === 'menu-left' ? styles.gutterLeft : styles.gutterRight}>
      <Icon name="ellipsis" size={16} tintColor={theme.textSoft} />
    </View>
  )
}

function ReadTicks({ status }: { status?: ChatMessage['status'] }) {
  const theme = useTheme()
  if (!status) return null
  // Single grey check: sent. Double grey: delivered. Double blue: read.
  const tint = status === 'read' ? '#34B7F1' : 'rgba(255,255,255,0.8)'
  if (status === 'sent') {
    return <Icon name="checkmark" size={12} tintColor={tint} />
  }
  return (
    <View style={styles.doubleTick}>
      <Icon name="checkmark" size={12} tintColor={tint} />
      <View style={styles.secondTick}>
        <Icon name="checkmark" size={12} tintColor={tint} />
      </View>
    </View>
  )
}

function TextBubble({
  message,
  onOpenImage,
}: {
  message: ChatMessage
  onOpenImage?: (url: string) => void
}) {
  const theme = useTheme()
  return (
    <View
      style={[
        styles.bubble,
        message.fromMe
          ? styles.bubbleMe
          : [
              styles.bubbleThem,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ],
      ]}
    >
      {!!message.quoted && (
        <View
          style={[
            styles.quoteBlock,
            { backgroundColor: theme.surfaceAlt },
            { backgroundColor: theme.surfaceAlt },
          ]}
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
        <View>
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
          {message.pending && <UploadSpinner />}
        </View>
      )}
      {(!!message.content || !!message.deleted) && (
        <Text
          style={
            message.fromMe
              ? styles.bubbleTextMe
              : [styles.bubbleTextThem, { color: theme.text }]
          }
        >
          {message.deleted ? (
            <Text style={styles.deletedText}>This message was deleted</Text>
          ) : (
            message.content
          )}
        </Text>
      )}
      <View style={styles.bubbleFooter}>
        <Text
          style={
            message.fromMe
              ? styles.timeTextMe
              : [styles.timeTextThem, { color: theme.textSoft }]
          }
        >
          {message.time}
        </Text>
        {message.fromMe && <ReadTicks status={message.status} />}
      </View>
    </View>
  )
}

function CallBubble({ message }: { message: ChatMessage }) {
  const theme = useTheme()
  const call = message.call!
  const missed = !!call.missed
  const title = missed
    ? `Missed ${call.kind === 'video' ? 'Video' : 'Audio'} Call`
    : `${call.kind === 'video' ? 'Video' : 'Audio'} Call Ended`

  if (missed) {
    return (
      <View
        style={[
          [styles.callBubbleOutline, { borderColor: theme.border }],
          { backgroundColor: theme.surface },
          { backgroundColor: theme.surface },
        ]}
      >
        <View
          style={[
            styles.callIconCircleDanger,
            { backgroundColor: theme.danger },
          ]}
        >
          <Icon
            name={call.kind === 'video' ? 'video.fill' : 'phone.down.fill'}
            size={16}
            tintColor={colors.light.neutral.white}
          />
        </View>
        <View>
          <Text style={[styles.callTitleDark, { color: theme.text }]}>
            {title}
          </Text>
          <Text style={[styles.callSubtitleDark, { color: theme.textMuted }]}>
            {call.duration}
          </Text>
        </View>
      </View>
    )
  }

  return (
    <View style={[styles.callBubbleFilled, { backgroundColor: theme.success }]}>
      <View style={styles.callIconCircleLight}>
        <Icon
          name={call.kind === 'video' ? 'video.fill' : 'phone.fill'}
          size={16}
          tintColor={theme.success}
        />
      </View>
      <View>
        <Text style={styles.callTitleLight}>{title}</Text>
        <Text style={styles.callSubtitleLight}>{call.duration}</Text>
      </View>
    </View>
  )
}

function VoiceBubble({ message }: { message: ChatMessage }) {
  const theme = useTheme()
  return (
    <View style={[styles.bubble, styles.bubbleMe, styles.voiceBubble]}>
      <View style={styles.voiceRow}>
        <View style={[styles.playButton, { backgroundColor: theme.surface }]}>
          <Icon
            name="play.fill"
            size={14}
            tintColor={colors.light.primary[500]}
          />
        </View>
        <View style={styles.waveform}>
          {WAVEFORM_HEIGHTS.map((h, i) => (
            <View key={i} style={[styles.waveformBar, { height: h }]} />
          ))}
        </View>
      </View>
      <View style={styles.bubbleFooter}>
        <Text style={styles.timeTextMe}>{message.voice?.duration}</Text>
        <Text style={styles.timeTextMe}>{message.time}</Text>
        <ReadTicks status={message.status} />
      </View>
    </View>
  )
}

/** A file or audio attachment: tapping opens it in the system viewer. */
/** Spinner laid over a photo or file while it uploads. */
function UploadSpinner() {
  return (
    <View style={styles.uploadOverlay} accessibilityLabel="Uploading">
      <ActivityIndicator color="#FFFFFF" />
    </View>
  )
}

/** A file or audio attachment: tapping opens it in the system viewer. */
function FileBubble({ message }: { message: ChatMessage }) {
  const theme = useTheme()
  const file = message.file!
  const tint = message.fromMe ? '#FFFFFF' : theme.text
  // Nothing to open until the upload has finished.
  const uploading = !!message.pending || !file.url
  if (file.isAudio && file.url && !uploading) {
    return <AudioBubble url={file.url} fromMe={!!message.fromMe} />
  }
  return (
    <Pressable
      onPress={uploading ? undefined : () => void Linking.openURL(file.url)}
      disabled={uploading}
      accessibilityRole="link"
      accessibilityLabel={`Open ${file.name}`}
      style={[
        styles.bubble,
        message.fromMe ? styles.bubbleMe : styles.bubbleThem,
        styles.fileRow,
      ]}
    >
      {uploading ? (
        <ActivityIndicator color={tint} />
      ) : (
        <Icon
          name={file.isAudio ? 'waveform' : 'doc.text.fill'}
          size={20}
          tintColor={tint}
        />
      )}
      <Text numberOfLines={1} style={[styles.fileName, { color: tint }]}>
        {file.name}
      </Text>
    </Pressable>
  )
}

/** Link preview shown under a text message that contains a URL. */
function LinkCard({
  link,
  fromMe,
}: {
  link: NonNullable<ChatMessage['link']>
  fromMe: boolean
}) {
  const theme = useTheme()
  const tint = fromMe ? '#FFFFFF' : theme.text
  return (
    <Pressable
      onPress={() => void Linking.openURL(link.url)}
      accessibilityRole="link"
      style={[styles.linkCard, { borderColor: theme.border }]}
    >
      {!!link.imageUrl && (
        <Image
          source={{ uri: link.imageUrl }}
          style={styles.linkCardImage}
          contentFit="cover"
        />
      )}
      <Text numberOfLines={2} style={[styles.fileName, { color: tint }]}>
        {link.title}
      </Text>
      <Text
        numberOfLines={1}
        style={[styles.linkCardUrl, { color: theme.textMuted }]}
      >
        {link.url}
      </Text>
    </Pressable>
  )
}

function LinkBubble({ message }: { message: ChatMessage }) {
  const theme = useTheme()
  const link = message.link!
  return (
    <View style={[styles.bubble, styles.bubbleMe, styles.linkBubble]}>
      {!!link.imageUrl && (
        <Image
          source={{ uri: link.imageUrl }}
          style={styles.linkImage}
          contentFit="cover"
        />
      )}
      <Text style={styles.bubbleTextMe}>{link.title}</Text>
      <View style={styles.bubbleFooter}>
        <Text style={styles.linkUrl} numberOfLines={1}>
          {link.url}
        </Text>
      </View>
      <View style={styles.linkFooterRow}>
        <Text style={styles.timeTextMe}>{message.time}</Text>
        <ReadTicks status={message.status} />
        {message.status === 'sent' && (
          <Text style={[styles.sentLabel, { color: theme.success }]}>Sent</Text>
        )}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  uploadOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderRadius: 12,
  },
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    maxWidth: 260,
  },
  fileName: {
    fontSize: 14,
    flexShrink: 1,
  },
  linkCard: {
    marginTop: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    padding: 10,
    gap: 4,
    maxWidth: 260,
  },
  linkCardImage: {
    width: '100%',
    height: 120,
    borderRadius: 8,
  },
  linkCardUrl: {
    fontSize: 12,
  },
  // Two checks overlapping, so delivered and read show as a double tick.
  doubleTick: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  secondTick: {
    marginLeft: -6,
  },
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
  },
  dividerLineDanger: {
    backgroundColor: 'rgba(239,68,68,0.3)',
  },
  dividerTextDanger: {
    fontSize: 12,
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  pressableWrap: {
    position: 'relative',
  },
  pinBadgeMe: {
    position: 'absolute',
    top: -6,
    left: -6,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.light.primary[600],
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
    transform: [{ rotate: '-30deg' }],
  },
  pinBadgeThem: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.light.primary[600],
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
    transform: [{ rotate: '-30deg' }],
  },
  rowMe: {
    justifyContent: 'flex-end',
  },
  rowThem: {
    justifyContent: 'flex-start',
  },
  gutterLeft: {
    marginRight: 8,
  },
  gutterRight: {
    marginLeft: 8,
  },
  bubble: {
    maxWidth: 280,
    borderRadius: 18,
    padding: 12,
  },
  bubbleMe: {
    backgroundColor: colors.light.primary[500],
    borderBottomRightRadius: 4,
  },
  bubbleThem: {
    borderWidth: 1,
    borderBottomLeftRadius: 4,
  },
  quoteBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 8,
    marginBottom: 8,
  },
  quoteBar: {
    width: 3,
    height: 16,
    borderRadius: 2,
    backgroundColor: colors.light.primary[400],
  },
  quoteText: {
    fontSize: 13,
    flexShrink: 1,
  },
  bubbleTextMe: {
    fontSize: 15,
    color: colors.light.neutral.white,
    lineHeight: 21,
  },
  bubbleTextThem: {
    fontSize: 15,
    lineHeight: 21,
  },
  deletedText: {
    fontStyle: 'italic',
    opacity: 0.6,
  },
  bubbleFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 6,
  },
  timeTextMe: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.75)',
  },
  timeTextThem: {
    fontSize: 11,
  },
  callBubbleFilled: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 18,
    padding: 12,
    minWidth: 220,
  },
  callIconCircleLight: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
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
  callBubbleOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 18,
    padding: 12,
    minWidth: 220,
  },
  callIconCircleDanger: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  callTitleDark: {
    fontSize: 14,
    fontWeight: '700',
  },
  callSubtitleDark: {
    fontSize: 12,
    marginTop: 1,
  },
  voiceBubble: {
    minWidth: 220,
  },
  voiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  playButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waveform: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  waveformBar: {
    width: 2,
    borderRadius: 1,
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
  linkBubble: {
    minWidth: 240,
    borderWidth: 1.5,
    borderColor: colors.light.primary[300],
  },
  linkImage: {
    width: '100%',
    height: 120,
    borderRadius: 10,
    marginBottom: 8,
  },
  linkUrl: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    flex: 1,
  },
  linkFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 4,
  },
  sentLabel: {
    fontSize: 11,
    marginLeft: 4,
  },
})

export const MessageBubble = memo(MessageBubbleBase)

/** Non-text content (voice, link, file, link preview). The group bubble reuses it so both chat types render the same attachments. */
export function MessageBody({ message }: { message: ChatMessage }) {
  return (
    <>
      {message.kind === 'voice' && <VoiceBubble message={message} />}
      {message.kind === 'link' && <LinkBubble message={message} />}
      {message.kind === 'file' && message.file && (
        <FileBubble message={message} />
      )}
      {message.kind === 'text' && !!message.link && (
        <LinkCard link={message.link} fromMe={message.fromMe} />
      )}
    </>
  )
}
