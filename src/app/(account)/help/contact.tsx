import { TextInput } from '@/components/ui/AppText'
import { useTheme } from '@/hooks/use-theme'
import { useState } from 'react'
import { Alert } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { Icon } from '@/components/ui/Icon'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Text } from '@/components/ui/Text'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { ActionSheet } from '@/components/ui/ActionSheet'
import { DangFooter } from '@/components/account/DangFooter'
import { colors } from '@/theme/colors'
import { useHelpCategories } from '@/api/hooks/help.hooks'
import { useCreateSupportTicket } from '@/api/hooks/support.hooks'
import { uploadsApi } from '@/api/services/uploads.service'
import { pickImageFromLibrary } from '@/lib/imagePicker'
import { useUIStore } from '@/store/useUIStore'

const MAX_ATTACHMENTS = 5

interface Attachment {
  uploadId: string
  uri: string
}

export default function ContactSupportScreen() {
  const theme = useTheme()
  const params = useLocalSearchParams<{
    category?: string
    categoryId?: string
  }>()
  const categoriesQuery = useHelpCategories()
  const categories = categoriesQuery.data ?? []
  const [categoryId, setCategoryId] = useState(params.categoryId ?? '')
  const [category, setCategory] = useState(params.category ?? '')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [attachments, setAttachments] = useState<Attachment[]>([])
  const [uploading, setUploading] = useState(false)
  const [categorySheetVisible, setCategorySheetVisible] = useState(false)
  const createTicket = useCreateSupportTicket()
  const showToast = useUIStore((s) => s.showToast)

  const canSubmit =
    !!categoryId &&
    message.trim().length > 0 &&
    !uploading &&
    !createTicket.isPending

  const handleAddAttachment = async () => {
    if (attachments.length >= MAX_ATTACHMENTS) {
      showToast(`You can attach up to ${MAX_ATTACHMENTS} files`, 'info')
      return
    }
    const picked = await pickImageFromLibrary()
    if (picked.status === 'denied') {
      Alert.alert('Photos access needed', 'Allow photo access to attach files.')
      return
    }
    if (picked.status !== 'success') return
    setUploading(true)
    try {
      const uploaded = await uploadsApi.uploadImage(
        picked.uri,
        'SUPPORT_ATTACHMENT',
      )
      setAttachments((prev) => [
        ...prev,
        { uploadId: uploaded.uploadId, uri: picked.uri },
      ])
    } catch {
      showToast('Could not upload that file. Please try again.', 'error')
    } finally {
      setUploading(false)
    }
  }

  const handleSubmit = async () => {
    if (!canSubmit) return
    try {
      const ticket = await createTicket.mutateAsync({
        body: message.trim(),
        subject: subject.trim() || undefined,
        categoryId,
        attachmentUploadIds: attachments.map((a) => a.uploadId),
        source: 'APP',
      })
      router.replace(`/(account)/help/request-submitted?id=${ticket.id}`)
    } catch {
      showToast('Could not send your request. Please try again.', 'error')
    }
  }

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: theme.bgAlt },
        { backgroundColor: theme.bgAlt },
      ]}
      edges={['top']}
    >
      <View style={styles.header}>
        <Pressable
          style={[
            styles.backButton,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
          onPress={() => router.back()}
          hitSlop={8}
        >
          <Icon name="chevron.left" size={18} tintColor={theme.text} />
        </Pressable>
        <Text variant="h3" style={styles.headerTitle}>
          Contact Support
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.iconWrap}>
          <Icon
            name="headphones"
            size={30}
            tintColor={colors.light.primary[500]}
          />
        </View>
        <Text style={[styles.heading, { color: theme.text }]}>
          We’re Here To Help!
        </Text>
        <Text style={[styles.subheading, { color: theme.textMuted }]}>
          Tell us what is going on and we will get back to you as soon as
          possible.
        </Text>

        <Text style={[styles.fieldLabel, { color: theme.textAlt }]}>
          Category
        </Text>
        <Pressable
          style={[
            [styles.selectField, { borderColor: theme.border }],
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
          onPress={() => setCategorySheetVisible(true)}
        >
          <Text
            style={[
              [styles.selectValue, { color: theme.text }],
              !category && [
                styles.selectPlaceholder,
                { color: theme.textSoft },
              ],
            ]}
          >
            {category || 'Select a category'}
          </Text>
          <Icon name="chevron.down" size={16} tintColor={theme.textSoft} />
        </Pressable>

        <Input
          label="Subject (Optional)"
          value={subject}
          onChangeText={setSubject}
          placeholder="e.g. Premium membership not showing"
          containerStyle={styles.field}
        />

        <Text style={[styles.fieldLabel, { color: theme.textAlt }]}>
          Tell us more
        </Text>
        <TextInput
          value={message}
          onChangeText={setMessage}
          placeholder="Describe what's happening..."
          placeholderTextColor={theme.textSoft}
          multiline
          textAlignVertical="top"
          style={[
            [styles.textarea, { borderColor: theme.border, color: theme.text }],
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
        />

        <Text style={[styles.fieldLabel, { color: theme.textAlt }]}>
          Attachments (Optional)
        </Text>
        <Pressable
          style={[
            [styles.selectField, { borderColor: theme.border }],
            { backgroundColor: theme.surface },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Add attachment"
          disabled={uploading}
          onPress={handleAddAttachment}
        >
          <Icon name="paperclip" size={16} tintColor={theme.textSoft} />
          <Text
            style={[styles.attachmentPlaceholder, { color: theme.textSoft }]}
          >
            {uploading
              ? 'Uploading...'
              : attachments.length > 0
                ? `${attachments.length} of ${MAX_ATTACHMENTS} attached, tap to add`
                : 'Upload a screenshot or file'}
          </Text>
        </Pressable>

        <Button
          title={createTicket.isPending ? 'Sending...' : 'Send request'}
          loading={createTicket.isPending}
          disabled={!canSubmit}
          onPress={handleSubmit}
          style={styles.submitButton}
        />

        <DangFooter />
      </ScrollView>

      <ActionSheet
        visible={categorySheetVisible}
        onClose={() => setCategorySheetVisible(false)}
        actions={categories.map((c) => ({
          label: c.name,
          onPress: () => {
            setCategoryId(c.id)
            setCategory(c.name)
          },
        }))}
      />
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
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 17,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 40,
  },
  iconWrap: {
    alignSelf: 'center',
    width: 72,
    height: 72,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: colors.light.primary[200],
    backgroundColor: colors.light.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  heading: {
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 6,
  },
  subheading: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginBottom: 24,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  selectField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.5,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 18,
  },
  selectValue: {
    flex: 1,
    fontSize: 15,
  },
  selectPlaceholder: {},
  attachmentPlaceholder: {
    fontSize: 15,
  },
  field: {
    marginBottom: 18,
  },
  textarea: {
    height: 110,
    borderWidth: 1.5,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    marginBottom: 18,
  },
  submitButton: {
    borderRadius: 999,
    marginTop: 8,
  },
})
