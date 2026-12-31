import { TextInput } from '@/components/ui/AppText'
import { Image } from 'expo-image'
import { Icon } from '@/components/ui/Icon'
import { useTheme } from '@/hooks/use-theme'
import { router, useLocalSearchParams } from 'expo-router'
import type { SymbolViewProps } from 'expo-symbols'
import { useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { ApiError } from '@/api/client'
import { useCreatePostMutation } from '@/api/hooks/posts.hooks'
import type { PostMinTier } from '@/api/services/posts.service'
import { useSpaces } from '@/api/hooks/spaces.hooks'
import { uploadsApi } from '@/api/services/uploads.service'
import { pickImageFromCamera, pickMediaFromLibrary } from '@/lib/imagePicker'
import { prepareFileForPost, type PreparedFile } from '@/lib/postImage'
import { pickFilesFromDevice } from '@/lib/filePicker'
import {
  ALL_SISTERS,
  AudienceSheet,
  RichTextToolbar,
  type TextFormat,
} from '@/components/community'
import { Text } from '@/components/ui/Text'
import { useUIStore } from '@/store'
import { PostHtml, hasHtml } from '@/lib/html/postHtml'
import { colors } from '@/theme/colors'

const MAX_LENGTH = 1000

// Formatting is stored as HTML, the same markup the feed and post pages render.
const FORMAT_MARKERS: Record<TextFormat, [string, string]> = {
  bold: ['<b>', '</b>'],
  italic: ['<i>', '</i>'],
  underline: ['<u>', '</u>'],
  strikethrough: ['<s>', '</s>'],
  bullet: ['', ''],
  numbered: ['', ''],
  link: ['', ''],
}

const PLACEHOLDER_TEXT: Partial<Record<TextFormat, string>> = {
  bold: 'bold text',
  italic: 'italic text',
  underline: 'underlined text',
  strikethrough: 'struck text',
  link: 'link text',
}

const MAX_MEDIA = 4

const TIERS: PostMinTier[] = ['FREE', 'BABY', 'BOSS', 'LEADER', 'INNER_CIRCLE']
const TIER_LABELS: Record<PostMinTier, string> = {
  FREE: 'Free',
  BABY: 'Baby',
  BOSS: 'Boss',
  LEADER: 'Leader',
  INNER_CIRCLE: 'Inner Circle',
}

/** An attachment the author picked; it uploads when the post is sent. */
interface MediaItem {
  id: string
  uri: string
  name: string
  mimeType?: string
  isImage: boolean
  isVideo: boolean
  status: 'ready' | 'uploading' | 'uploaded' | 'failed'
  uploadId?: string
}

function toMediaItem(
  uri: string,
  fileName?: string,
  mimeType?: string,
): MediaItem {
  const name = fileName ?? uri.split('?')[0].split('/').pop() ?? 'File'
  return {
    id: `media-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    uri,
    name,
    mimeType,
    isImage: mimeType
      ? mimeType.startsWith('image/')
      : /\.(jpe?g|png|heic|webp|gif)$/i.test(name),
    isVideo: mimeType
      ? mimeType.startsWith('video/')
      : /\.(mp4|mov|m4v|webm)$/i.test(name),
    status: 'ready',
  }
}

export default function CreatePostScreen() {
  const theme = useTheme()
  const { slug, parentId } = useLocalSearchParams<{
    slug?: string
    parentId?: string
  }>()
  const showToast = useUIStore((s) => s.showToast)
  const {
    data: spacesPage,
    isLoading: spacesLoading,
    error: spacesError,
    refetch: refetchSpaces,
  } = useSpaces()
  const spaces = spacesPage?.items ?? []
  const { mutateAsync: createPost, isPending: isCreating } =
    useCreatePostMutation()

  const [content, setContent] = useState('')
  const [selection, setSelection] = useState({ start: 0, end: 0 })
  const [selectedCommunityId, setCommunityId] = useState<string>(ALL_SISTERS)
  const [audienceVisible, setAudienceVisible] = useState(false)
  const [keyboardVisible, setKeyboardVisible] = useState(false)
  const [media, setMedia] = useState<MediaItem[]>([])
  const [linkOpen, setLinkOpen] = useState(false)
  const [linkUrl, setLinkUrl] = useState('https://')
  const [linkSelected, setLinkSelected] = useState('')

  const insertLink = () => {
    const url = linkUrl.trim()
    if (!/^https?:\/\/\S+$/i.test(url)) {
      showToast('Enter a full link starting with https://', 'error')
      return
    }
    const { start, end } = selection
    const text = linkSelected || 'link'
    const safeUrl = url.replace(/"/g, '%22')
    const markup = `<a href="${safeUrl}">${text}</a>`
    setContent(content.slice(0, start) + markup + content.slice(end))
    setLinkOpen(false)
    setLinkUrl('https://')
  }

  /** Converts HEIC to JPEG and drops WebP, which posts don't accept. */
  const prepareAll = async (files: PreparedFile[]): Promise<MediaItem[]> => {
    const items: MediaItem[] = []
    let rejectedWebp = false
    for (const file of files) {
      const result = await prepareFileForPost(file)
      if (result.status === 'rejected') {
        rejectedWebp = true
        continue
      }
      items.push(
        toMediaItem(result.file.uri, result.file.name, result.file.mimeType),
      )
    }
    if (rejectedWebp)
      showToast(
        'WebP images aren’t supported. Please choose JPEG or PNG.',
        'error',
      )
    return items
  }

  const addMedia = (items: MediaItem[]) => {
    setMedia((list) => [...list, ...items].slice(0, MAX_MEDIA))
  }

  const limitReached = () => {
    showToast(`You can attach up to ${MAX_MEDIA} files to a post.`, 'error')
  }

  const attachLibrary = async () => {
    const remaining = MAX_MEDIA - media.length
    if (remaining <= 0) return limitReached()
    const result = await pickMediaFromLibrary(remaining)
    if (result.status === 'success') {
      const prepared = await prepareAll(
        result.items.map((i) => ({
          uri: i.uri,
          name: i.fileName ?? i.uri.split('?')[0].split('/').pop() ?? 'File',
          mimeType: i.mimeType,
        })),
      )
      addMedia(prepared)
    } else if (result.status === 'denied') {
      showToast(
        'Please allow photo library access in Settings to choose media.',
        'error',
      )
    }
  }

  const attachCamera = async () => {
    if (media.length >= MAX_MEDIA) return limitReached()
    const result = await pickImageFromCamera()
    if (result.status === 'success')
      addMedia([toMediaItem(result.uri, undefined, 'image/jpeg')])
    else if (result.status === 'denied') {
      showToast(
        'Please allow camera access in Settings to take a photo.',
        'error',
      )
    }
  }

  const attachFiles = async () => {
    const remaining = MAX_MEDIA - media.length
    if (remaining <= 0) return limitReached()
    const result = await pickFilesFromDevice()
    if (result.status === 'success') {
      const prepared = await prepareAll(
        result.files
          .slice(0, remaining)
          .map((f) => ({ uri: f.uri, name: f.name, mimeType: f.mimeType })),
      )
      addMedia(prepared)
    }
  }

  const removeMedia = (id: string) => {
    setMedia((list) => list.filter((m) => m.id !== id))
  }

  const setMediaStatus = (id: string, patch: Partial<MediaItem>) => {
    setMedia((list) => list.map((m) => (m.id === id ? { ...m, ...patch } : m)))
  }

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () =>
      setKeyboardVisible(true),
    )
    const hide = Keyboard.addListener('keyboardDidHide', () =>
      setKeyboardVisible(false),
    )
    return () => {
      show.remove()
      hide.remove()
    }
  }, [])
  const [isAnonymous, setIsAnonymous] = useState(false)
  const [isGated, setIsGated] = useState(false)
  const [minTier, setMinTier] = useState<PostMinTier>('BABY')

  // Derive the default space during render rather than syncing it into state in an effect.
  const defaultSpace =
    spaces.find((s) => s.id === slug || s.slug === slug) ?? spaces[0]
  const communityId =
    selectedCommunityId !== ALL_SISTERS
      ? selectedCommunityId
      : (defaultSpace?.id ?? ALL_SISTERS)

  const community = spaces.find((c) => c.id === communityId)
  const audienceLabel =
    communityId === ALL_SISTERS
      ? 'Choose a space'
      : (community?.name ?? 'Choose a space')
  const canPost = content.trim().length > 0 && communityId !== ALL_SISTERS

  const [isUploading, setIsUploading] = useState(false)
  const isPosting = isCreating || isUploading

  const handlePost = async () => {
    if (communityId === ALL_SISTERS) return
    setIsUploading(true)
    try {
      // Upload every attachment at once. Promise.all keeps the ids in the order the user picked them.
      const mediaUploadIds = await Promise.all(
        media.map(async (item) => {
          if (item.uploadId) return item.uploadId
          setMediaStatus(item.id, { status: 'uploading' })
          try {
            const uploaded = await uploadsApi.uploadFile(
              {
                uri: item.uri,
                name: item.name,
                mimeType: item.mimeType,
              },
              'POST_MEDIA',
            )
            setMediaStatus(item.id, {
              status: 'uploaded',
              uploadId: uploaded.uploadId,
            })
            return uploaded.uploadId
          } catch (e) {
            setMediaStatus(item.id, { status: 'failed' })
            throw new Error(
              `Could not upload ${item.name}: ${e instanceof Error ? e.message : ''}`,
            )
          }
        }),
      )
      setIsUploading(false)
      const created = await createPost({
        spaceId: communityId,
        contentType: 'TEXT',
        body: content.trim(),
        parentId: parentId || undefined,
        mediaUploadIds: mediaUploadIds.length ? mediaUploadIds : undefined,
        isAnonymous,
        isGated,
        minTier: isGated ? minTier : undefined,
      })
      router.back()
    } catch (err) {
      setIsUploading(false)
      console.error('[create-post] error', err)
      const message =
        err instanceof ApiError || err instanceof Error
          ? err.message
          : 'Could not create this post. Please try again.'
      showToast(message, 'error')
    }
  }

  const applyFormat = (format: TextFormat) => {
    const { start, end } = selection

    if (format === 'link') {
      // Link text comes from the selection; the URL is entered in the link bar.
      setLinkSelected(content.slice(start, end))
      setLinkOpen(true)
      return
    }

    if (format === 'bullet' || format === 'numbered') {
      const lineStart = content.lastIndexOf('\n', start - 1) + 1
      const marker = format === 'bullet' ? '<li>' : '1. '
      const next =
        content.slice(0, lineStart) + marker + content.slice(lineStart)
      setContent(next)
      const cursor = start + marker.length
      setSelection({ start: cursor, end: cursor })
      return
    }

    const [open, close] = FORMAT_MARKERS[format]
    const selected = content.slice(start, end) || PLACEHOLDER_TEXT[format] || ''
    const next =
      content.slice(0, start) + open + selected + close + content.slice(end)
    setContent(next)
    setSelection({
      start: start + open.length,
      end: start + open.length + selected.length,
    })
  }

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: theme.bg },
        { backgroundColor: theme.bg },
      ]}
      edges={['top', 'bottom']}
    >
      {/* Lifts the text box and toolbar above the keyboard. */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.header}>
          <Pressable
            style={[
              styles.iconButton,
              { backgroundColor: theme.surface },
              { backgroundColor: theme.surface },
            ]}
            onPress={() => router.back()}
          >
            <Icon name="chevron.left" size={18} tintColor={theme.text} />
          </Pressable>
          <Text variant="h3">Create Post</Text>
          <Pressable
            style={[
              styles.postButton,
              (!canPost || isPosting) && styles.postButtonDisabled,
            ]}
            disabled={!canPost || isPosting}
            onPress={handlePost}
          >
            <Text style={styles.postButtonText}>
              {isPosting ? 'Posting…' : 'Post'}
            </Text>
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {/* Tappable clearance under the header: tapping it dismisses the keyboard. */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Dismiss keyboard"
            onPress={Keyboard.dismiss}
            style={styles.dismissSpace}
          />
          <Pressable
            style={styles.audienceRow}
            onPress={() => setAudienceVisible(true)}
          >
            <Text style={[styles.audienceLabel, { color: theme.textMuted }]}>
              Posting in:
            </Text>
            <Text style={styles.audienceValue}>{audienceLabel}</Text>
            <Icon
              name="chevron.down"
              size={12}
              tintColor={colors.light.primary[500]}
            />
          </Pressable>

          <View style={[styles.textBox, { backgroundColor: theme.surface }]}>
            <TextInput
              style={[styles.textInput, { color: theme.text }]}
              value={content}
              onChangeText={setContent}
              onSelectionChange={(e) => setSelection(e.nativeEvent.selection)}
              placeholder="What's on your mind, sister?"
              placeholderTextColor={theme.textSoft}
              multiline
              maxLength={MAX_LENGTH}
            />
          </View>

          {hasHtml(content) && (
            <View style={[styles.previewBox, { borderColor: theme.border }]}>
              <Text variant="caption">Preview</Text>
              <PostHtml body={content} color={theme.text} />
            </View>
          )}

          <Pressable
            style={[styles.anonymousRow, { borderTopColor: theme.border }]}
            onPress={() => setIsAnonymous((v) => !v)}
          >
            <View style={styles.anonymousText}>
              <Text style={[styles.anonymousTitle, { color: theme.text }]}>
                Post Anonymously
              </Text>
              <Text variant="caption">
                Your identity will remain hidden from other sisters.
              </Text>
            </View>
            <Toggle value={isAnonymous} onChange={setIsAnonymous} />
          </Pressable>
          <Pressable
            style={[styles.anonymousRow, { borderTopColor: theme.border }]}
            onPress={() => setIsGated((v) => !v)}
          >
            <View style={styles.anonymousText}>
              <Text style={[styles.anonymousTitle, { color: theme.text }]}>
                Members Only
              </Text>
              <Text variant="caption">
                Only members at or above the chosen tier can see this post.
              </Text>
            </View>
            <Toggle value={isGated} onChange={setIsGated} />
          </Pressable>
          {isGated && (
            <View style={styles.tierRow}>
              {TIERS.map((tier) => {
                const active = minTier === tier
                return (
                  <Pressable
                    key={tier}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => setMinTier(tier)}
                    style={[
                      styles.tierChip,
                      {
                        borderColor: theme.border,
                        backgroundColor: active
                          ? colors.light.primary[500]
                          : theme.surface,
                      },
                    ]}
                  >
                    <Text
                      variant="caption"
                      style={{
                        color: active ? colors.light.neutral.white : theme.text,
                      }}
                    >
                      {TIER_LABELS[tier]}
                    </Text>
                  </Pressable>
                )
              })}
            </View>
          )}
          {media.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.mediaStrip}
            >
              {media.map((item) => (
                <View
                  key={item.id}
                  style={[styles.mediaTile, { borderColor: theme.border }]}
                >
                  {item.isImage ? (
                    <Image
                      source={{ uri: item.uri }}
                      style={styles.mediaImage}
                      contentFit="cover"
                    />
                  ) : (
                    <View
                      style={[
                        styles.mediaImage,
                        styles.mediaFile,
                        { backgroundColor: theme.surface },
                      ]}
                    >
                      <Icon
                        name={item.isVideo ? 'play.fill' : 'doc.text'}
                        size={22}
                        tintColor={theme.text}
                      />
                      <Text variant="caption" numberOfLines={2}>
                        {item.name}
                      </Text>
                    </View>
                  )}
                  {item.status === 'uploading' && (
                    <View
                      style={styles.mediaBusy}
                      accessibilityLabel="Uploading"
                    >
                      <ActivityIndicator color={colors.light.neutral.white} />
                    </View>
                  )}
                  {item.status === 'failed' && (
                    <View style={styles.mediaBusy}>
                      <Text
                        variant="caption"
                        style={{ color: colors.light.neutral.white }}
                      >
                        Failed
                      </Text>
                    </View>
                  )}
                  {!isPosting && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${item.name}`}
                      hitSlop={8}
                      onPress={() => removeMedia(item.id)}
                      style={styles.imageRemove}
                    >
                      <Icon
                        name="xmark"
                        size={12}
                        tintColor={colors.light.neutral.white}
                      />
                    </Pressable>
                  )}
                </View>
              ))}
            </ScrollView>
          )}
        </ScrollView>

        <View style={[styles.footer, { borderTopColor: theme.border }]}>
          {linkOpen && (
            <View style={styles.linkBar}>
              <TextInput
                style={[
                  styles.linkInput,
                  { color: theme.text, backgroundColor: theme.surface },
                ]}
                value={linkUrl}
                onChangeText={setLinkUrl}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                placeholder="https://"
                placeholderTextColor={theme.textSoft}
              />
              <Pressable style={styles.linkApply} onPress={insertLink}>
                <Text style={styles.postButtonText}>Add link</Text>
              </Pressable>
              <Pressable onPress={() => setLinkOpen(false)} hitSlop={8}>
                <Text variant="caption">Cancel</Text>
              </Pressable>
            </View>
          )}
          <RichTextToolbar
            length={content.length}
            maxLength={MAX_LENGTH}
            onFormat={applyFormat}
          />
          {keyboardVisible && (
            <View style={styles.dismissRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Dismiss keyboard"
                hitSlop={8}
                onPress={Keyboard.dismiss}
                style={[
                  styles.dismissButton,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <Icon name="chevron.down" size={18} tintColor={theme.text} />
              </Pressable>
            </View>
          )}

          <View style={styles.iconRow}>
            <RowIconButton
              icon="photo"
              accessibilityLabel="Add photos and videos from library"
              onPress={attachLibrary}
            />
            <RowIconButton
              icon="camera"
              accessibilityLabel="Take a photo"
              onPress={attachCamera}
            />
            <RowIconButton
              icon="doc.text"
              accessibilityLabel="Attach files"
              onPress={attachFiles}
            />
            <RowIconButton
              icon="at"
              onPress={() => setContent((c) => `${c}@`)}
            />
            <RowIconButton
              icon="number"
              onPress={() => setContent((c) => `${c}#`)}
            />
          </View>
        </View>
      </KeyboardAvoidingView>

      <AudienceSheet
        visible={audienceVisible}
        onClose={() => setAudienceVisible(false)}
        communities={spaces}
        isLoading={spacesLoading}
        errorMessage={
          spacesError
            ? spacesError instanceof ApiError
              ? spacesError.message
              : 'Could not load your communities.'
            : undefined
        }
        onRetry={() => refetchSpaces()}
        selectedId={communityId}
        onSelect={(id) => {
          setCommunityId(id)
          setAudienceVisible(false)
        }}
      />
    </SafeAreaView>
  )
}

function RowIconButton({
  icon,
  onPress,
  accessibilityLabel,
}: {
  icon: SymbolViewProps['name']
  onPress?: () => void
  accessibilityLabel?: string
}) {
  const theme = useTheme()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.rowIconButton,
        { backgroundColor: theme.surface },
        { backgroundColor: theme.surface },
      ]}
      onPress={onPress}
    >
      <Icon name={icon} size={18} tintColor={theme.textAlt} />
    </Pressable>
  )
}

function Toggle({
  value,
  onChange,
}: {
  value: boolean
  onChange: (value: boolean) => void
}) {
  const theme = useTheme()
  return (
    <Pressable
      style={[
        styles.toggleTrack,
        { backgroundColor: theme.textSoft },
        value && styles.toggleTrackActive,
      ]}
      onPress={() => onChange(!value)}
      hitSlop={6}
    >
      <View
        style={[
          [styles.toggleThumb, { backgroundColor: '#FFFFFF' }],
          value && styles.toggleThumbActive,
        ]}
      />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  linkBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingBottom: 8,
  },
  linkInput: {
    flex: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
  },
  linkApply: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.light.primary[500],
  },
  previewBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  postButton: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.light.primary[500],
  },
  postButtonDisabled: {
    opacity: 0.4,
  },
  postButtonText: {
    color: colors.light.neutral.white,
    fontWeight: '700',
    fontSize: 14,
  },
  tierRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingVertical: 8,
  },
  tierChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  mediaStrip: {
    gap: 10,
    paddingVertical: 4,
  },
  mediaTile: {
    width: 120,
    height: 120,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  mediaImage: {
    width: '100%',
    height: '100%',
  },
  mediaFile: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    gap: 6,
  },
  mediaBusy: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  imageRemove: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  dismissSpace: {
    height: 28,
    marginHorizontal: -20,
  },
  dismissRow: {
    alignItems: 'flex-end',
    paddingTop: 6,
  },
  dismissButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 16,
  },
  audienceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  audienceLabel: {
    fontSize: 14,
  },
  audienceValue: {
    color: colors.light.primary[500],
    fontWeight: '700',
    fontSize: 14,
  },
  textBox: {
    flex: 1,
    borderRadius: 16,
    minHeight: 300,
  },
  textInput: {
    flex: 1,
    padding: 16,
    fontSize: 16,
    textAlignVertical: 'top',
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 12,
    borderTopWidth: 1,
  },
  iconRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    gap: 12,
    marginTop: 4,
  },
  rowIconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  anonymousRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 16,
    gap: 12,
  },
  anonymousText: {
    flex: 1,
    gap: 2,
  },
  anonymousTitle: {
    fontSize: 15,
    fontWeight: '500',
  },
  toggleTrack: {
    width: 48,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.light.border,
    padding: 3,
  },
  toggleTrackActive: {
    backgroundColor: colors.light.primary[500],
  },
  toggleThumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  toggleThumbActive: {
    transform: [{ translateX: 20 }],
  },
})
