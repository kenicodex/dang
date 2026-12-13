import { useEngagementStore } from '@/store/useEngagementStore'
import { useTheme } from '@/hooks/use-theme'
import { toggleLike as toggleLikeQueued } from '@/lib/engagementQueue'
import {
  PageError,
  PageLoading,
  PageNotFound,
} from '@/components/ui/PageStates'
import { useMemo, useState } from 'react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Icon } from '@/components/ui/Icon'
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Text } from '@/components/ui/Text'
import { PostDetail } from '@/components/community/PostDetail'
import { ReplyItem } from '@/components/community/ReplyItem'
import { ReplyComposerBar } from '@/components/community/ReplyComposerBar'
import {
  toLegacyPost,
  buildReplyTree,
} from '@/components/community/postAdapters'
import { ApiError } from '@/api/client'
import { useCreatePostMutation, usePostThread } from '@/api/hooks/posts.hooks'
import { useAuthStore, useUIStore } from '@/store'
import type { Reply } from '@/types/community'
import { usePullToRefresh } from '@/hooks/usePullToRefresh'

export default function PostDetailScreen() {
  const theme = useTheme()
  const { refreshControl } = usePullToRefresh()
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const user = useAuthStore((s) => s.user)
  const showToast = useUIStore((s) => s.showToast)

  const {
    data: thread,
    isPending: threadPending,
    isError: threadError,
    refetch,
  } = usePostThread(id ?? '')
  const { mutateAsync: createPost } = useCreatePostMutation()

  const likedIds = useEngagementStore((s) => s.likedIds)
  const [replyTarget, setReplyTarget] = useState<Reply | null>(null)

  const post = useMemo(
    () => (thread ? toLegacyPost(thread.post, likedIds) : undefined),
    [thread, likedIds],
  )
  const replies = useMemo(
    () =>
      thread ? buildReplyTree(thread.post.id, thread.replies, likedIds) : [],
    [thread, likedIds],
  )

  if (threadPending) return <PageLoading />
  if (threadError) return <PageError onRetry={() => refetch()} />
  if (!post || !thread) {
    return (
      <PageNotFound
        title="This post is no longer available"
        description="It may have been deleted, or it may be hidden."
        browseHref="/(community)/feed"
        browseLabel="Back to the feed"
      />
    )
  }

  const toggleLike = (postId: string) => toggleLikeQueued(postId)

  const handleSubmitReply = async (content: string) => {
    try {
      await createPost({
        spaceId: thread.post.spaceId,
        parentId: replyTarget?.id ?? thread.post.id,
        contentType: 'TEXT',
        body: content,
        isAnonymous: false,
      })
      await refetch()
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Could not post your reply. Please try again.'
      showToast(message, 'error')
    } finally {
      setReplyTarget(null)
    }
  }

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: theme.bg },
        { backgroundColor: theme.bg },
      ]}
      edges={['top']}
    >
      <View style={styles.header}>
        <Pressable style={styles.iconButton} onPress={() => router.back()}>
          <Icon name="chevron.left" size={18} tintColor={theme.text} />
        </Pressable>
        <Text variant="h3" style={styles.headerTitle}>
          Post
        </Text>
        <View style={styles.iconButton} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 12 : 0}
      >
        <ScrollView
          refreshControl={refreshControl}
          keyboardShouldPersistTaps="handled"
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <PostDetail
            post={post}
            onLike={() => toggleLike(post.id)}
            onReply={() => setReplyTarget(null)}
            onBookmark={() => {}}
          />

          <View
            style={[
              styles.divider,
              { backgroundColor: theme.surfaceAlt },
              { backgroundColor: theme.surfaceAlt },
            ]}
          />

          <View style={styles.repliesSection}>
            {replies.length > 0 ? (
              replies.map((reply) => (
                <ReplyItem
                  key={reply.id}
                  reply={reply}
                  onLike={(r) => toggleLike(r.id)}
                  onReply={setReplyTarget}
                />
              ))
            ) : (
              <Text style={[styles.empty, { color: theme.textMuted }]}>
                No replies yet. Be the first to join the conversation.
              </Text>
            )}
          </View>
        </ScrollView>

        <ReplyComposerBar
          replyingToName={
            replyTarget
              ? replyTarget.isAnonymous
                ? replyTarget.anonymousHandle || 'Anonymous'
                : replyTarget.author?.displayName
              : undefined
          }
          onCancelReplyTo={() => setReplyTarget(null)}
          onSubmit={handleSubmitReply}
          userAvatarUri={user?.avatarUrl}
          userInitials={(user?.displayName ?? 'Me').slice(0, 2).toUpperCase()}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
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
  headerTitle: {
    flex: 1,
    textAlign: 'center',
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingBottom: 24,
  },
  divider: {
    height: 8,
  },
  repliesSection: {
    paddingHorizontal: 16,
  },
  empty: {
    textAlign: 'center',
    marginTop: 40,
    paddingHorizontal: 20,
  },
})
