import { useState } from 'react'
import { useTheme } from '@/hooks/use-theme'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { router } from 'expo-router'
import { Icon } from '@/components/ui/Icon'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Text } from '@/components/ui/Text'
import { Checkbox } from '@/components/ui/Checkbox'
import { DangFooter } from '@/components/account/DangFooter'
import { ApiError } from '@/api/client'
import { useDeleteAccountMutation } from '@/api/hooks/users.hooks'
import { useUIStore } from '@/store/useUIStore'

const DELETED_ITEMS = [
  'Your profile and personal information',
  'Your posts, comments, and community activity',
  'Daily faith posts & reflections',
  'Learning progress and certificates',
  'Points, badges, streaks, and leaderboard rankings',
  'Event registrations and attendance history',
]

export default function DeleteAccountScreen() {
  const theme = useTheme()
  const { mutateAsync: deleteAccount, isPending: isDeleting } =
    useDeleteAccountMutation()
  const showToast = useUIStore((s) => s.showToast)
  const [confirmed, setConfirmed] = useState(false)

  const handleDelete = async () => {
    try {
      await deleteAccount()
      router.replace('/(auth)')
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Could not delete your account. Please try again.'
      showToast(message, 'error')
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
          Delete Account
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[styles.warningBanner, { backgroundColor: theme.dangerSoft }]}
        >
          <View style={styles.warningTitleRow}>
            <Icon
              name="exclamationmark.circle.fill"
              size={16}
              tintColor={theme.danger}
            />
            <Text style={[styles.warningTitle, { color: theme.danger }]}>
              Permanent Action Warning
            </Text>
          </View>
          <Text style={[styles.warningBody, { color: theme.textAlt }]}>
            Deleting your account is permanent and cannot be undone. Once your
            account is deleted, you will lose access to your profile, courses,
            community activity, event registrations, saved content, and
            subscription benefits. Please review the information below before
            continuing.
          </Text>
        </View>

        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          What Will Be Deleted
        </Text>
        <View style={styles.list}>
          {DELETED_ITEMS.map((item) => (
            <View key={item} style={styles.listRow}>
              <Icon
                name="checkmark.circle.fill"
                size={16}
                tintColor={theme.success}
              />
              <Text style={[styles.listText, { color: theme.textAlt }]}>
                {item}
              </Text>
            </View>
          ))}
        </View>

        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          Confirmation Checkbox
        </Text>
        <Pressable
          style={styles.confirmRow}
          onPress={() => setConfirmed((v) => !v)}
        >
          <Checkbox checked={confirmed} onChange={setConfirmed} />
          <Text style={[styles.confirmText, { color: theme.textAlt }]}>
            I understand that deleting my account is permanent and cannot be
            undone.
          </Text>
        </Pressable>

        <Pressable style={styles.keepAccount} onPress={() => router.back()}>
          <Text style={[styles.keepAccountText, { color: theme.textSoft }]}>
            Keep My Account
          </Text>
        </Pressable>

        <Pressable
          style={[
            [styles.deleteButton, { backgroundColor: theme.dangerSoft }],
            (!confirmed || isDeleting) && styles.deleteButtonDisabled,
          ]}
          disabled={!confirmed || isDeleting}
          onPress={handleDelete}
        >
          <Text style={[styles.deleteButtonText, { color: theme.danger }]}>
            {isDeleting ? 'Deleting…' : 'Yes, Delete My Account'}
          </Text>
        </Pressable>

        <DangFooter />
      </ScrollView>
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
    fontSize: 18,
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  warningBanner: {
    borderRadius: 18,
    padding: 16,
    marginBottom: 24,
  },
  warningTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  warningTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  warningBody: {
    fontSize: 13,
    lineHeight: 19,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 12,
  },
  list: {
    gap: 12,
    marginBottom: 24,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  listText: {
    flex: 1,
    fontSize: 14,
  },
  confirmRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 20,
  },
  confirmText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  keepAccount: {
    alignItems: 'center',
    marginBottom: 14,
  },
  keepAccountText: {
    fontSize: 13,
    fontWeight: '600',
  },
  deleteButton: {
    borderRadius: 999,
    paddingVertical: 16,
    alignItems: 'center',
  },
  deleteButtonDisabled: {
    opacity: 0.5,
  },
  deleteButtonText: {
    fontSize: 15,
    fontWeight: '700',
  },
})
