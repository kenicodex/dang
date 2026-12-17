import { Image } from 'expo-image'
import { Icon } from '@/components/ui/Icon'
import { useTheme } from '@/hooks/use-theme'
import { router, useLocalSearchParams } from 'expo-router'
import type { SymbolViewProps } from 'expo-symbols'
import { useEffect, useState } from 'react'
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { ApiError } from '@/api/client'
import { useCreatePostMutation } from '@/api/hooks/posts.hooks'
import { useSpaces } from '@/api/hooks/spaces.hooks'
import { uploadsApi } from '@/api/services/uploads.service'
import { pickImageFromCamera, pickImageFromLibrary } from '@/lib/imagePicker'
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

export default function CreatePostScreen() {
  const theme = useTheme()
  const { slug } = useLocalSearchParams<{ slug?: string }>()
  const showToast = useUIStore((s) => s.showToast)
  const {
    data: spacesPage,
    isLoading: spacesLoading,
    error: spacesError,
    refetch: refetchSpaces,
  } = useSpaces()
  const spaces = spacesPage?.items ?? []
  const { mutateAsync: createPost, isPending: isPosting } =
    useCreatePostMutation()

  const [content, setContent] = useState('')
  const [selection, setSelection] = useState({ start: 0, end: 0 })
  const [selectedCommunityId, setCommunityId] = useState<string>(ALL_SISTERS)
  const [audienceVisible, setAudienceVisible] = useState(false)
  const [keyboardVisible, setKeyboardVisible] = useState(false)
  const [imageUri, setImageUri] = useState<string | null>(null)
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

  const attachImage = async (
    pick: () => ReturnType<typeof pickImageFromLibrary>,
    deniedMessage: string,
  ) => {
    const result = await pick()
    if (result.status === 'success') setImageUri(result.uri)
    else if (result.status === 'denied') showToast(deniedMessage, 'error')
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

  const handlePost = async () => {
    if (communityId === ALL_SISTERS) return
    try {
      const mediaUploadIds = imageUri
        ? [(await uploadsApi.uploadImage(imageUri)).uploadId]
        : undefined
      await createPost({
        spaceId: communityId,
        contentType: 'TEXT',
        body: content.trim(),
        mediaUploadIds,
        isAnonymous,
      })
      router.back()
    } catch (err) {
      const message =
        err instanceof ApiError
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
          {imageUri && (
            <View style={styles.imagePreview}>
              <Image
                source={{ uri: imageUri }}
                style={styles.imagePreviewImage}
                contentFit="cover"
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Remove photo"
                hitSlop={8}
                onPress={() => setImageUri(null)}
                style={styles.imageRemove}
              >
                <Icon
                  name="xmark"
                  size={12}
                  tintColor={colors.light.neutral.white}
                />
              </Pressable>
            </View>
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
              accessibilityLabel="Add photo from library"
              onPress={() =>
                attachImage(
                  pickImageFromLibrary,
                  'Please allow photo library access in Settings to choose a photo.',
                )
              }
            />
            <RowIconButton
              icon="camera"
              accessibilityLabel="Take a photo"
              onPress={() =>
                attachImage(
                  pickImageFromCamera,
                  'Please allow camera access in Settings to take a photo.',
                )
              }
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
      style={[styles.toggleTrack, value && styles.toggleTrackActive]}
      onPress={() => onChange(!value)}
      hitSlop={6}
    >
      <View
        style={[
          [styles.toggleThumb, { backgroundColor: theme.surface }],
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
  imagePreview: {
    width: 120,
    height: 120,
    borderRadius: 12,
    overflow: 'hidden',
  },
  imagePreviewImage: {
    width: '100%',
    height: '100%',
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
    fontWeight: '600',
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
  },
  toggleThumbActive: {
    transform: [{ translateX: 20 }],
  },
})
