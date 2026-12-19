import { useMemo, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, useRouter } from 'expo-router'

import { ApiError } from '@/api/client'
import {
  useApprovePostMutation,
  useRejectPostMutation,
  usePendingSpacePosts,
} from '@/api/hooks/posts.hooks'
import type { Post } from '@/api/services/posts.service'
import {
  ModerationConfirmDialog,
  ModerationResultSheet,
} from '@/components/community/ModerationDialogs'
import { PostHtml } from '@/lib/html/postHtml'
import { Avatar } from '@/components/ui/Avatar'
import { Icon } from '@/components/ui/Icon'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'
import { initialsOf } from '@/lib/initials'
import { timeAgo } from '@/lib/time'
import { useUIStore } from '@/store'
import { colors } from '@/theme/colors'

/** Reason sent with a rejection. The member sees it on their post. */
const REJECT_REASON = 'This post does not follow the space guidelines.'

type Action = { type: 'approve' | 'reject'; post: Post }

export default function PendingPostsScreen() {
  const theme = useTheme()
  const router = useRouter()
  const { id } = useLocalSearchParams<{ id: string }>()
  const showToast = useUIStore((s) => s.showToast)

  const { data, isPending, hasNextPage, fetchNextPage, isFetchingNextPage } =
    usePendingSpacePosts(id ?? '')
  const posts = useMemo(
    () => data?.pages.flatMap((page) => page.items) ?? [],
    [data],
  )

  const { mutateAsync: approve, isPending: approving } =
    useApprovePostMutation()
  const { mutateAsync: reject, isPending: rejecting } = useRejectPostMutation()
  const busy = approving || rejecting

  const [action, setAction] = useState<Action | null>(null)
  const [result, setResult] = useState<{
    tone: 'success' | 'danger'
    post: Post
  } | null>(null)

  const runAction = async () => {
    if (!action) return
    try {
      if (action.type === 'approve') {
        await approve(action.post.id)
        setResult({ tone: 'success', post: action.post })
      } else {
        await reject({ id: action.post.id, reason: REJECT_REASON })
        setResult({ tone: 'danger', post: action.post })
      }
      setAction(null)
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : 'Could not update this post. Please try again.',
        'error',
      )
    }
  }

  const isApprove = action?.type === 'approve'

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.bgAlt }]}
      edges={['top', 'bottom']}
    >
      <View style={styles.header}>
        <Pressable
          style={[styles.backButton, { backgroundColor: theme.surface }]}
          onPress={() => router.back()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Icon name="chevron.left" size={18} tintColor={theme.text} />
        </Pressable>
        <Text variant="h3" style={styles.title}>
          Pending Posts
        </Text>
        <View style={styles.backButton} />
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        {isPending ? (
          <Text style={[styles.empty, { color: theme.textMuted }]}>
            Loading pending posts…
          </Text>
        ) : posts.length === 0 ? (
          <Text style={[styles.empty, { color: theme.textMuted }]}>
            No posts are waiting for review.
          </Text>
        ) : (
          posts.map((post) => (
            <View
              key={post.id}
              style={[styles.card, { backgroundColor: theme.surface }]}
            >
              <View style={styles.authorRow}>
                <Avatar
                  source={
                    post.author?.avatarUrl
                      ? { uri: post.author.avatarUrl }
                      : undefined
                  }
                  initials={initialsOf(
                    post.isAnonymous
                      ? 'Anonymous'
                      : (post.author?.displayName ?? 'Member'),
                  )}
                  size="sm"
                />
                <Text style={[styles.author, { color: theme.text }]}>
                  {post.isAnonymous
                    ? 'Anonymous'
                    : (post.author?.displayName ?? 'Member')}
                </Text>
                <Text style={[styles.time, { color: theme.textMuted }]}>
                  {timeAgo(post.createdAt)}
                </Text>
              </View>
              <PostHtml
                body={post.body}
                style={[styles.body, { color: theme.textAlt }]}
              />
              <View style={styles.actions}>
                <Pressable
                  style={[styles.pill, { backgroundColor: theme.dangerSoft }]}
                  onPress={() => setAction({ type: 'reject', post })}
                  disabled={busy}
                  accessibilityRole="button"
                  accessibilityLabel="Reject post"
                >
                  <Text style={[styles.pillText, { color: theme.danger }]}>
                    Reject
                  </Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.pill,
                    { backgroundColor: colors.light.semantic.successBg },
                  ]}
                  onPress={() => setAction({ type: 'approve', post })}
                  disabled={busy}
                  accessibilityRole="button"
                  accessibilityLabel="Approve post"
                >
                  <Text
                    style={[
                      styles.pillText,
                      { color: colors.light.semantic.success },
                    ]}
                  >
                    Approve
                  </Text>
                </Pressable>
              </View>
            </View>
          ))
        )}

        {hasNextPage && (
          <Pressable
            style={styles.more}
            onPress={() => fetchNextPage()}
            disabled={isFetchingNextPage}
          >
            <Text style={{ color: theme.brandText, fontWeight: '600' }}>
              {isFetchingNextPage ? 'Loading…' : 'Load more'}
            </Text>
          </Pressable>
        )}
      </ScrollView>

      <ModerationConfirmDialog
        visible={action !== null}
        tone={isApprove ? 'info' : 'danger'}
        title={isApprove ? 'Approve this post?' : 'Reject this post?'}
        body={
          isApprove
            ? 'This post will be visible to everyone in the space once approved'
            : 'The post will be removed from the space and won’t be visible to others'
        }
        confirmLabel={isApprove ? 'yes, approve' : 'yes, reject'}
        busy={busy}
        onConfirm={runAction}
        onCancel={() => setAction(null)}
      />

      <ModerationResultSheet
        visible={result !== null}
        tone={result?.tone ?? 'success'}
        title={result?.tone === 'danger' ? 'Post rejected' : 'Post Approved'}
        body={
          result?.tone === 'danger'
            ? 'The post has been removed from the space'
            : 'The post is now visible to everyone in the space'
        }
        actionLabel={result?.tone === 'danger' ? 'Done' : 'View Post'}
        onAction={() => {
          const target = result
          setResult(null)
          if (target?.tone === 'success') {
            router.push(`/(community)/thread/${target.post.id}`)
          }
        }}
        onClose={() => setResult(null)}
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
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 17,
  },
  list: {
    padding: 16,
    gap: 14,
  },
  empty: {
    textAlign: 'center',
    marginTop: 40,
  },
  card: {
    borderRadius: 18,
    padding: 16,
    gap: 10,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  author: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
  },
  time: {
    fontSize: 13,
  },
  body: {
    fontSize: 15,
    lineHeight: 21,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 4,
  },
  pill: {
    paddingHorizontal: 22,
    paddingVertical: 9,
    borderRadius: 999,
  },
  pillText: {
    fontSize: 14,
    fontWeight: '600',
  },
  more: {
    alignItems: 'center',
    paddingVertical: 12,
  },
})
