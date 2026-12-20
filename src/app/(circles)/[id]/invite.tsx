import { useState } from 'react'
import { useTheme } from '@/hooks/use-theme'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Icon } from '@/components/ui/Icon'

import { Text } from '@/components/ui/Text'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { ApiError } from '@/api/client'
import {
  useInviteToSpaceMutation,
  useSpace,
  useSpaceMembers,
} from '@/api/hooks/spaces.hooks'
import { isSpaceModerator } from '@/components/community/spaceRoles'
import { useAuthStore, useUIStore } from '@/store'

/** Only moderators and owners can invite people; everyone else sees a notice. */
export default function CircleInviteScreen() {
  const theme = useTheme()
  const router = useRouter()
  const { id } = useLocalSearchParams<{ id: string }>()
  const currentUserId = useAuthStore((s) => s.user?.id)
  const { data: space, isPending: spacePending } = useSpace(id ?? '')
  const { data: members = [], isPending: membersPending } = useSpaceMembers(
    id ?? '',
  )

  if (spacePending || membersPending) return null

  if (!space || !isSpaceModerator(space, members, currentUserId)) {
    return (
      <SafeAreaView
        style={{ flex: 1, backgroundColor: theme.bg }}
        edges={['top', 'bottom']}
      >
        <Pressable
          onPress={() => router.back()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Close"
          style={styles.noAccessClose}
        >
          <Icon name="xmark" size={16} tintColor={theme.text} />
        </Pressable>
        <View style={styles.noAccess}>
          <Text variant="h3">Only moderators can invite people</Text>
          <Text style={{ color: theme.textMuted, textAlign: 'center' }}>
            Ask a moderator of this space to send an invite.
          </Text>
        </View>
      </SafeAreaView>
    )
  }

  return <CircleInviteForm />
}

function CircleInviteForm() {
  const theme = useTheme()
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const showToast = useUIStore((s) => s.showToast)
  const { mutateAsync: inviteToSpace, isPending } = useInviteToSpaceMutation()
  const [email, setEmail] = useState('')

  const handleInvite = async () => {
    if (!id) return
    try {
      await inviteToSpace({ id, input: { email: email.trim() } })
      showToast('Invitation sent.', 'success')
      router.back()
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Could not send this invite. Please try again.'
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
        <Text variant="h3" style={styles.title}>
          Invite to Circle
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.content}>
        <Input
          label="Email address"
          required
          value={email}
          onChangeText={setEmail}
          placeholder="friend@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Button
          title="Send Invite"
          disabled={!email.trim()}
          loading={isPending}
          style={styles.submit}
          onPress={handleInvite}
        />
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  noAccessClose: {
    alignSelf: 'flex-start',
    padding: 16,
  },
  noAccess: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 32,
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
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  submit: {
    marginTop: 24,
  },
})
