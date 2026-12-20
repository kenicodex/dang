import { useTheme } from '@/hooks/use-theme'
import {
  PageError,
  PageLoading,
  PageNotFound,
} from '@/components/ui/PageStates'
import { useState } from 'react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Icon } from '@/components/ui/Icon'

import { Text } from '@/components/ui/Text'
import { Button } from '@/components/ui/Button'
import { ApiError } from '@/api/client'
import {
  useApplyToSpaceMutation,
  useSpace,
  useSpaceMembers,
} from '@/api/hooks/spaces.hooks'
import { useAuthStore, useUIStore } from '@/store'
import { isSpaceModerator } from '@/components/community/spaceRoles'
import { colors } from '@/theme/colors'
import { usePullToRefresh } from '@/hooks/usePullToRefresh'

export default function CircleDetailScreen() {
  const theme = useTheme()
  const { refreshControl } = usePullToRefresh()
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const showToast = useUIStore((s) => s.showToast)
  const currentUserId = useAuthStore((s) => s.user?.id)

  const {
    data: space,
    isLoading,
    isError,
    refetch: refetchSpace,
  } = useSpace(id ?? '')
  const { data: members = [] } = useSpaceMembers(id ?? '')
  const { mutateAsync: applyToSpace, isPending: isApplying } =
    useApplyToSpaceMutation()
  const [applied, setApplied] = useState(false)

  const canInvite = !!space && isSpaceModerator(space, members, currentUserId)
  const isMember =
    !!currentUserId &&
    members.some((member) => member.memberId === currentUserId)

  const handleApply = async () => {
    if (!id) return
    try {
      await applyToSpace({ id, acceptGuidelines: true })
      setApplied(true)
      showToast('Your application has been sent for review.', 'success')
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Could not send your application. Please try again.'
      showToast(message, 'error')
    }
  }

  if (isLoading) return <PageLoading />
  if (isError) return <PageError onRetry={() => refetchSpace()} />

  if (!space) {
    return (
      <PageNotFound
        title="Circle not found"
        description="This circle may have been removed, or it may be private."
        browseHref="/(circles)"
        browseLabel="Browse circles"
      />
    )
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
        <Text variant="h3" style={styles.title} numberOfLines={1}>
          {space.name}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        refreshControl={refreshControl}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.emoji}>{space.emoji ?? '🔒'}</Text>
        <Text style={[styles.description, { color: theme.textAlt }]}>
          {space.description}
        </Text>
        <Text style={[styles.memberCount, { color: theme.textMuted }]}>
          {space.memberCount} members
        </Text>

        {isMember ? (
          <View style={styles.linksRow}>
            <Pressable
              style={[
                styles.linkButton,
                { backgroundColor: theme.surface },
                { backgroundColor: theme.surface },
              ]}
              onPress={() => router.push(`/(circles)/${id}/members`)}
            >
              <Text style={[styles.linkButtonText, { color: theme.text }]}>
                Members
              </Text>
            </Pressable>
            {canInvite && (
              <Pressable
                style={[
                  styles.linkButton,
                  { backgroundColor: theme.surface },
                  { backgroundColor: theme.surface },
                ]}
                onPress={() => router.push(`/(circles)/${id}/invite`)}
              >
                <Text style={[styles.linkButtonText, { color: theme.text }]}>
                  Invite
                </Text>
              </Pressable>
            )}
          </View>
        ) : (
          <Button
            title={applied ? 'Application sent' : 'Apply to join'}
            disabled={applied}
            loading={isApplying}
            style={styles.applyButton}
            onPress={handleApply}
          />
        )}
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
  title: {
    flex: 1,
    fontSize: 18,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 40,
    alignItems: 'center',
  },
  emoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  description: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
  },
  memberCount: {
    fontSize: 13,
    marginTop: 8,
  },
  applyButton: {
    marginTop: 24,
    alignSelf: 'stretch',
  },
  linksRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
    alignSelf: 'stretch',
  },
  linkButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 999,
    alignItems: 'center',
  },
  linkButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
  empty: {
    textAlign: 'center',
    marginTop: 40,
  },
})
