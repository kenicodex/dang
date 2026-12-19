import { Icon } from '@/components/ui/Icon'
import { useTheme } from '@/hooks/use-theme'
import { Pressable, StyleSheet, View } from 'react-native'
import { router } from 'expo-router'
import { PostMedia } from './PostMedia'
import { usePostEngagement } from './usePostEngagement'

import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Text } from '@/components/ui/Text'
import { PostHtml } from '@/lib/html/postHtml'
import { colors } from '@/theme/colors'
import type { Post } from '@/types/community'
import { AnonymousAvatar } from './AnonymousAvatar'

interface PostDetailProps {
  post: Post
  onLike?: () => void
  onReply?: () => void
  onRepost?: () => void
  onBookmark?: () => void
  onShare?: () => void
  onMore?: () => void
}

export function PostDetail({
  post,
  onLike,
  onReply,
  onRepost,
  onBookmark,
  onShare,
  onMore,
}: PostDetailProps) {
  const theme = useTheme()
  const engagement = usePostEngagement(post)

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        {post.isAnonymous ? (
          <AnonymousAvatar size="md" />
        ) : (
          <Pressable
            disabled={!post.author?.id}
            onPress={() =>
              router.push(`/(community)/profile/${post.author?.id}`)
            }
            accessibilityRole="button"
            accessibilityLabel={`View ${post.author?.displayName ?? 'member'}'s profile`}
          >
            <Avatar
              uri={post.author?.avatarUrl}
              initials={post.author?.displayName?.slice(0, 2) || '??'}
              size="md"
            />
          </Pressable>
        )}
        <View style={styles.headerText}>
          <View style={styles.nameRow}>
            <Text variant="h3" style={styles.name}>
              {post.isAnonymous
                ? post.anonymousHandle || 'Anonymous Sister'
                : post.author?.displayName}
            </Text>
            {post.isPinned && <Badge label="📌 Pinned" tone="info" />}
          </View>
          <Text variant="caption">{post.timeAgo}</Text>
        </View>
        <Pressable hitSlop={8} onPress={onMore}>
          <Icon name="ellipsis" size={18} tintColor={theme.textSoft} />
        </Pressable>
      </View>

      <PostHtml body={post.content} color={theme.text} style={styles.content} />

      {post.tags?.[0] && (
        <View style={styles.tagPill}>
          <Text style={styles.tagPillText}>#{post.tags[0]}</Text>
        </View>
      )}

      {post.mediaUrls && post.mediaUrls.length > 0 && (
        <PostMedia mediaUrls={post.mediaUrls} />
      )}

      <View style={styles.actions}>
        <View style={styles.actionsLeft}>
          <Pressable onPress={onLike ?? engagement.like} hitSlop={8}>
            <Icon
              name={engagement.liked ? 'heart.fill' : 'heart'}
              size={22}
              tintColor={engagement.liked ? theme.danger : theme.text}
            />
          </Pressable>
          <Pressable onPress={onReply} hitSlop={8}>
            <Icon name="bubble.left" size={22} tintColor={theme.text} />
          </Pressable>
          <Pressable onPress={onRepost} hitSlop={8}>
            <Icon name="arrow.2.squarepath" size={22} tintColor={theme.text} />
          </Pressable>
        </View>
        <View style={styles.actionsRight}>
          <Pressable hitSlop={8} onPress={onBookmark ?? engagement.save}>
            <Icon
              name={engagement.saved ? 'bookmark.fill' : 'bookmark'}
              size={20}
              tintColor={theme.text}
            />
          </Pressable>
          <Pressable hitSlop={8} onPress={onShare}>
            <Icon name="paperplane" size={20} tintColor={theme.text} />
          </Pressable>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 12,
  },
  headerText: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    fontSize: 16,
  },
  content: {
    fontSize: 16,
    lineHeight: 23,
  },
  tagPill: {
    marginTop: 10,
    alignSelf: 'flex-start',
    backgroundColor: colors.light.primary[50],
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  tagPillText: {
    color: colors.light.primary[500],
    fontSize: 12,
    fontWeight: '600',
  },
  media: {
    width: '100%',
    aspectRatio: 16 / 11,
    borderRadius: 14,
    marginTop: 14,
    marginBottom: 4,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 18,
  },
  actionsLeft: {
    flexDirection: 'row',
    gap: 22,
  },
  actionsRight: {
    flexDirection: 'row',
    gap: 20,
  },
})
