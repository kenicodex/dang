import React, { memo, useState } from 'react'
import { useTheme } from '@/hooks/use-theme'
import { router } from 'expo-router'
import { Share, View, Pressable, StyleSheet } from 'react-native'
import { Icon } from '@/components/ui/Icon'
import { usePostEngagement } from './usePostEngagement'

import { Card } from '@/components/ui/Card'
import { Text } from '@/components/ui/Text'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { colors } from '@/theme/colors'
import type { Post } from '@/types/community'
import { AnonymousAvatar } from './AnonymousAvatar'
import { StatusDot } from './StatusDot'
import { LiveRoomCard } from './LiveRoomCard'
import { PostHtml } from '@/lib/html/postHtml'

const COLLAPSED_LINES = 6

interface PostCardProps {
  post: Post
  showStatus?: boolean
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
  const { liked, saved, reposted, likeCount } = engagement
  const hasEngagement = (post.replyCount || 0) > 0 || likeCount > 0
  // Long bodies collapse to a few lines with a "See more" toggle. Expanding happens here, not on the single post.
  const [expanded, setExpanded] = useState(false)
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

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Open post by ${post.author?.displayName ?? 'member'}`}
    >
      <Card style={styles.card}>
        <View style={styles.header}>
          {post.isAnonymous ? (
            <AnonymousAvatar size="md" />
          ) : (
            <Avatar
              uri={post.author?.avatarUrl}
              initials={post.author?.displayName?.slice(0, 2) || '??'}
              size="md"
            />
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
            <View style={styles.metaRow}>
              <Text variant="caption">{post.timeAgo}</Text>
              {showStatus && (
                <>
                  <Text variant="caption"> · </Text>
                  <StatusDot status={post.moderationStatus} />
                </>
              )}
            </View>
          </View>
          <Pressable
            hitSlop={8}
            onPress={onMore}
            accessibilityRole="button"
            accessibilityLabel="More options"
          >
            <Icon name="ellipsis" size={18} tintColor={theme.textSoft} />
          </Pressable>
        </View>

        <View style={styles.content}>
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
            <View style={styles.tagPill}>
              <Text style={styles.tagPillText}>#{tag}</Text>
            </View>
          )}
        </View>

        {post.live && (
          <LiveRoomCard live={post.live} spaceId={post.channelId} />
        )}

        {post.attachments?.[0]?.type === 'image' && (
          <View
            style={[
              styles.mediaPlaceholder,
              { backgroundColor: theme.surfaceAlt },
              { backgroundColor: theme.surfaceAlt },
            ]}
          />
        )}

        {post.attachments?.[0]?.type === 'video' && (
          <View style={styles.videoPlaceholder}>
            <View style={styles.playButton}>
              <Icon
                name="play.fill"
                size={22}
                tintColor={colors.light.neutral.white}
              />
            </View>
          </View>
        )}

        <View style={[styles.actions, { borderTopColor: theme.border }]}>
          <View style={styles.actionsLeft}>
            <Pressable
              style={styles.action}
              onPress={onLike ?? engagement.like}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={liked ? 'Unlike' : 'Like'}
              accessibilityState={{ selected: !!liked }}
            >
              <Icon
                name={liked ? 'heart.fill' : 'heart'}
                size={18}
                tintColor={liked ? theme.danger : theme.textMuted}
              />
            </Pressable>
            <Pressable
              style={styles.action}
              onPress={onReply ?? defaultReply}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="Reply"
            >
              <Icon name="bubble.left" size={18} tintColor={theme.textMuted} />
            </Pressable>
            <Pressable
              style={styles.action}
              onPress={onRepost ?? engagement.repost}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="Repost"
            >
              <Icon
                name="arrow.2.squarepath"
                size={18}
                tintColor={theme.textMuted}
              />
            </Pressable>
          </View>
          <View style={styles.actionsRight}>
            <Pressable
              style={styles.action}
              onPress={onBookmark ?? engagement.save}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={saved ? 'Remove bookmark' : 'Bookmark'}
            >
              <Icon
                name={saved ? 'bookmark.fill' : 'bookmark'}
                size={18}
                tintColor={saved ? colors.light.primary[500] : theme.textMuted}
              />
            </Pressable>
            <Pressable
              style={styles.action}
              onPress={onShare ?? defaultShare}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="Share"
            >
              <Icon name="paperplane" size={18} tintColor={theme.textMuted} />
            </Pressable>
          </View>
        </View>

        {hasEngagement && (
          <View style={styles.summaryRow}>
            <View style={styles.summaryAvatars}>
              {post.replierAvatars?.slice(0, 3).map((uri, i) => (
                <Avatar
                  key={i}
                  uri={uri}
                  size="xs"
                  style={[styles.stackAvatar, { borderColor: theme.surface }]}
                />
              ))}
            </View>
            <Text variant="caption">
              {post.replyCount} replies · {likeCount} Likes
            </Text>
          </View>
        )}
      </Card>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 12,
  },
  seeMore: {
    marginTop: 4,
    fontWeight: '600',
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
    fontSize: 15,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  content: {
    marginBottom: 12,
  },
  tagPill: {
    marginTop: 8,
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
  mediaPlaceholder: {
    height: 140,
    borderRadius: 12,
    marginBottom: 12,
  },
  videoPlaceholder: {
    height: 220,
    borderRadius: 12,
    backgroundColor: colors.light.neutral.black,
    marginBottom: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: 12,
  },
  actionsLeft: {
    flexDirection: 'row',
    gap: 20,
  },
  actionsRight: {
    flexDirection: 'row',
    gap: 20,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  summaryAvatars: {
    flexDirection: 'row',
  },
  stackAvatar: {
    marginLeft: -6,
    borderWidth: 2,
  },
})

export const PostCard = memo(PostCardBase)
