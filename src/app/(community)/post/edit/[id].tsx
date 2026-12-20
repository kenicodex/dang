import { TextInput } from '@/components/ui/AppText'
import { useUpdatePostMutation } from '@/api/hooks/posts.hooks'
import { Icon } from '@/components/ui/Icon'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'
import { useUIStore } from '@/store/useUIStore'
import { colors } from '@/theme/colors'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

const MAX_LENGTH = 1000

/** Edit the text of your own post (PATCH /posts/{id}). */
export default function EditPostScreen() {
  const theme = useTheme()
  const params = useLocalSearchParams<{ id: string; body?: string }>()
  const postId = params.id ?? ''
  const [body, setBody] = useState(params.body ?? '')
  const showToast = useUIStore((s) => s.showToast)
  const update = useUpdatePostMutation()

  const trimmed = body.trim()
  const canSave = trimmed.length > 0 && trimmed !== (params.body ?? '').trim()

  const save = () => {
    if (!canSave || update.isPending) return
    update.mutate(
      { id: postId, input: { body: trimmed } },
      {
        onSuccess: () => {
          showToast('Post updated', 'success')
          router.back()
        },
        onError: (e) =>
          showToast(
            e instanceof Error ? e.message : 'Could not update post.',
            'error',
          ),
      },
    )
  }

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.bg }]}
      edges={['top', 'bottom']}
    >
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Cancel"
        >
          <Text>Cancel</Text>
        </Pressable>
        <Text variant="h3">Edit post</Text>
        <Pressable
          onPress={save}
          disabled={!canSave || update.isPending}
          accessibilityRole="button"
          accessibilityLabel="Save post"
          style={[
            styles.save,
            (!canSave || update.isPending) && styles.saveDisabled,
          ]}
        >
          <Text style={styles.saveText}>
            {update.isPending ? 'Saving…' : 'Save'}
          </Text>
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TextInput
          value={body}
          onChangeText={setBody}
          multiline
          autoFocus
          maxLength={MAX_LENGTH}
          placeholder="What's on your mind?"
          placeholderTextColor={theme.textMuted}
          style={[
            styles.input,
            { color: theme.text, backgroundColor: theme.surface },
          ]}
          textAlignVertical="top"
        />
        <View style={styles.footer}>
          <Icon name="info.circle" size={14} tintColor={theme.textMuted} />
          <Text variant="caption">
            {body.length}/{MAX_LENGTH} · Photos and videos can&apos;t be changed
            here.
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  save: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.light.primary[500],
  },
  saveDisabled: { opacity: 0.5 },
  saveText: { color: colors.light.neutral.white, fontWeight: '600' },
  input: {
    flex: 1,
    margin: 16,
    padding: 14,
    borderRadius: 14,
    fontSize: 16,
    lineHeight: 22,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
})
