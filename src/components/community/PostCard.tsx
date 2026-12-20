import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Icon } from '@/components/ui/Icon'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'
import { PostHtml } from '@/lib/html/postHtml'
import { colors } from '@/theme/colors'
import type { Post } from '@/types/community'
import { router } from 'expo-router'
import { memo, useState } from 'react'
import { Pressable, Share, StyleSheet, View } from 'react-native'
import { AnonymousAvatar } from './AnonymousAvatar'
import { LiveRoomCard } from './LiveRoomCard'
import { PostMedia } from './PostMedia'
import { PostMoreMenu } from './PostMoreMenu'
import { StatusDot } from './StatusDot'
import { usePostEngagement } from './usePostEngagement'

const COLLAPSED_LINES = 6

interface PostCardProps {
  post: Post
  showStatus?: boolean
  /** Draws a line from this avatar down to the next post, like a thread. */
  showThreadLine?: boolean
  /** Tighter side padding, used by full-width feeds. */
  compact?: boolean
  onPress?: () => void
  onLike?: () => void
  onReply?: () => void
  onRepost?: () => void
  onBookmark?: () => void
  onShare?: () => void
  onMore?: () => void
}

function PostCardBase({
  post,
  showStatus,
  showThreadLine,
  compact,
  onPress,
  onLike,
  onReply,
  onRepost,
  onBookmark,
  onShare,
  onMore,
}: PostCardProps) {
  const theme = useTheme()
  const tag = post.tags?.[0]
  const engagement = usePostEngagement(post)
  const { liked, saved, likeCount } = engagement
  const replyCount = post.replyCount ?? 0
  // Long bodies collapse to a few lines with a "See more" toggle. Expanding happens here, not on the single post.
  const [expanded, setExpanded] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [overflows, setOverflows] = useState(false)
  const onBodyLayout = (event: { nativeEvent: { lines: unknown[] } }) => {
    // Once the body has been clipped it stays flagged, even while collapsed.
    if (event.nativeEvent.lines.length >= COLLAPSED_LINES) setOverflows(true)
  }

  // Defaults, used when the parent does not pass its own handler.
  const defaultReply = () => router.push(`/(community)/thread/${post.id}`)
  const defaultShare = () => {
    void Share.share({ message: post.content }).catch(() => {})
  }
  const name = post.isAnonymous
    ? post.anonymousHandle || 'Anonymous Sister'
    : (post.author?.displayName ?? 'Member')

  return (
    <View style={[styles.wrap, compact && styles.wrapCompact]}>
      <Pressable
        style={styles.rail}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`Open post by ${name}`}
      >
        {post.isAnonymous ? (
          <AnonymousAvatar size="md" />
        ) : (
          <Pressable
            disabled={!post.author?.id}
            onPress={() =>
              router.push(`/(community)/profile/${post.author?.id}`)
            }
            accessibilityRole="button"
            accessibilityLabel={`View ${name}'s profile`}
          >
            <Avatar
              uri={post.author?.avatarUrl}
              initials={post.author?.displayName?.slice(0, 2) || '??'}
              size="md"
            />
          </Pressable>
        )}
        {showThreadLine && (
          <View
            style={[styles.threadLine, { backgroundColor: theme.border }]}
          />
        )}
      </Pressable>

      <View style={styles.body}>
        <Pressable
          style={styles.topRow}
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={`Open post by ${name}`}
        >
          <View style={styles.nameBlock}>
            <View style={styles.nameRow}>
              <Text
                style={[styles.name, { color: theme.text }]}
                numberOfLines={1}
              >
                {name}
              </Text>
              {post.isPinned && <Badge label="📌 Pinned" tone="info" />}
            </View>
          </View>
          <Text style={[styles.time, { color: theme.textMuted }]}>
            {post.timeAgo}
          </Text>
          <Pressable
            hitSlop={10}
            onPress={() => {
              setMenuOpen(true)
              onMore?.()
            }}
            accessibilityRole="button"
            accessibilityLabel="More options"
            style={styles.more}
          >
            <Icon name="ellipsis" size={18} tintColor={theme.textMuted} />
          </Pressable>
        </Pressable>

        {showStatus && (
          <View style={styles.statusRow}>
            <StatusDot status={post.moderationStatus} />
          </View>
        )}

        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={`Open post by ${name}`}
        >
          <PostHtml
            body={post.content}
            color={theme.text}
            numberOfLines={expanded ? undefined : COLLAPSED_LINES}
            onTextLayout={onBodyLayout}
          />
          {overflows && (
            <Pressable
              onPress={() => setExpanded((v) => !v)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={expanded ? 'Show less' : 'See more'}
            >
              <Text variant="caption" style={styles.seeMore}>
                {expanded ? 'See less' : 'See more'}
              </Text>
            </Pressable>
          )}
          {tag && (
            <Text style={[styles.tag, { color: colors.light.primary[500] }]}>
              #{tag}
            </Text>
          )}
        </Pressable>

        {post.live && (
          <LiveRoomCard live={post.live} spaceId={post.channelId} />
        )}

        {post.mediaUrls && post.mediaUrls.length > 0 && (
          <View style={styles.media}>
            <PostMedia mediaUrls={post.mediaUrls} onPress={onPress} />
          </View>
        )}

        <View style={styles.actions}>
          <View style={styles.actionsLeft}>
            <Pressable
              style={styles.action}
              onPress={onLike ?? engagement.like}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={liked ? 'Unlike' : 'Like'}
              accessibilityState={{ selected: !!liked }}
            >
              <Icon
                name={liked ? 'heart.fill' : 'heart'}
                size={22}
                tintColor={liked ? theme.danger : theme.text}
              />
              {likeCount > 0 && (
                <Text style={[styles.count, { color: theme.textMuted }]}>
                  {likeCount}
                </Text>
              )}
            </Pressable>
            <Pressable
              style={styles.action}
              onPress={onReply ?? defaultReply}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Reply"
            >
              <Icon name="bubble.left" size={22} tintColor={theme.text} />
              {replyCount > 0 && (
                <Text style={[styles.count, { color: theme.textMuted }]}>
                  {replyCount}
                </Text>
              )}
            </Pressable>
            <Pressable
              style={styles.action}
              onPress={onRepost ?? engagement.repost}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Repost"
            >
              <Icon
                name="arrow.2.squarepath"
                size={22}
                tintColor={theme.text}
              />
            </Pressable>
          </View>
          <View style={styles.actionsRight}>
            <Pressable
              style={styles.action}
              onPress={onBookmark ?? engagement.save}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={saved ? 'Remove bookmark' : 'Bookmark'}
            >
              <Icon
                name={saved ? 'bookmark.fill' : 'bookmark'}
                size={20}
                tintColor={saved ? colors.light.primary[500] : theme.text}
              />
            </Pressable>
            <Pressable
              style={styles.action}
              onPress={onShare ?? defaultShare}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Share"
            >
              <Icon name="paperplane" size={20} tintColor={theme.text} />
            </Pressable>
          </View>
        </View>
      </View>

      <PostMoreMenu
        post={post}
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 14,
    gap: 12,
  },
  wrapCompact: {
    paddingHorizontal: 6,
    gap: 10,
  },
  rail: {
    alignItems: 'center',
  },
  threadLine: {
    flex: 1,
    width: 2,
    borderRadius: 1,
    marginTop: 8,
    marginBottom: -14,
  },
  body: {
    flex: 1,
    minWidth: 0,
    paddingBottom: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  nameBlock: {
    flex: 1,
    minWidth: 0,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    fontSize: 16,
    fontWeight: '500',
  },
  time: {
    fontSize: 14,
  },
  more: {
    paddingLeft: 4,
  },
  statusRow: {
    marginTop: 2,
  },
  seeMore: {
    marginTop: 4,
    fontWeight: '600',
  },
  tag: {
    marginTop: 6,
    fontSize: 14,
    fontWeight: '600',
  },
  media: {
    marginTop: 10,
    borderRadius: 14,
    overflow: 'hidden',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  actionsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
  },
  actionsRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  count: {
    fontSize: 13,
  },
})

export const PostCard = memo(PostCardBase)
