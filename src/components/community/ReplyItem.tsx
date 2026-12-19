import { useTheme } from '@/hooks/use-theme'
import { usePostEngagement } from './usePostEngagement'
import React from 'react'
import { View, Pressable, StyleSheet } from 'react-native'
import { router } from 'expo-router'
import { Icon } from '@/components/ui/Icon'

import { Text } from '@/components/ui/Text'
import { Avatar } from '@/components/ui/Avatar'
import { AnonymousAvatar } from './AnonymousAvatar'
import { colors } from '@/theme/colors'
import { PostHtml } from '@/lib/html/postHtml'
import type { Reply } from '@/types/community'

const AVATAR_SIZE = 32

interface ReplyItemProps {
  reply: Reply
  depth?: number
  onLike?: (reply: Reply) => void
  onReply?: (reply: Reply) => void
  onRepost?: (reply: Reply) => void
  onBookmark?: (reply: Reply) => void
  onShare?: (reply: Reply) => void
  onMore?: (reply: Reply) => void
}

export function ReplyItem({
  reply,
  depth = 0,
  onLike,
  onReply,
  onRepost,
  onBookmark,
  onShare,
  onMore,
}: ReplyItemProps) {
  const theme = useTheme()
  const engagement = usePostEngagement(reply)
  const name = reply.isAnonymous
    ? reply.anonymousHandle || 'Anonymous'
    : (reply.author?.displayName ?? 'Member')
  const nestedCount = reply.replies?.length ?? 0

  return (
    <View
      style={
        depth === 0
          ? [styles.top, { borderBottomColor: theme.borderAlt }]
          : styles.nested
      }
    >
      {depth > 0 && <View style={styles.threadLine} />}
      <View style={styles.row}>
        {reply.isAnonymous ? (
          <AnonymousAvatar size="sm" />
        ) : (
          <Pressable
            disabled={!reply.author?.id}
            onPress={() =>
              router.push(`/(community)/profile/${reply.author?.id}`)
            }
            accessibilityRole="button"
            accessibilityLabel={`View ${reply.author?.displayName ?? 'member'}'s profile`}
          >
            <Avatar
              uri={reply.author?.avatarUrl}
              initials={reply.author?.displayName?.slice(0, 2)}
              size="sm"
            />
          </Pressable>
        )}
        <View style={styles.content}>
          <View style={styles.header}>
            <Text variant="h3" style={styles.name}>
              {name}
            </Text>
            <Text variant="caption" style={styles.time}>
              {reply.timeAgo}
            </Text>
            <Pressable hitSlop={8} onPress={() => onMore?.(reply)}>
              <Icon name="ellipsis" size={16} tintColor={theme.textSoft} />
            </Pressable>
          </View>

          <PostHtml
            body={reply.content}
            color={theme.textAlt}
            style={styles.text}
          />

          <View style={styles.actions}>
            <View style={styles.actionsLeft}>
              <Pressable
                style={styles.action}
                onPress={() => (onLike ? onLike(reply) : engagement.like())}
                hitSlop={6}
              >
                <Icon
                  name={engagement.liked ? 'heart.fill' : 'heart'}
                  size={16}
                  tintColor={engagement.liked ? theme.danger : theme.textMuted}
                />
                {engagement.likeCount > 0 && (
                  <Text variant="caption" style={styles.actionCount}>
                    {engagement.likeCount}
                  </Text>
                )}
              </Pressable>
              <Pressable
                style={styles.action}
                onPress={() => onReply?.(reply)}
                hitSlop={6}
              >
                <Icon
                  name="bubble.left"
                  size={16}
                  tintColor={theme.textMuted}
                />
                {nestedCount > 0 && (
                  <Text variant="caption" style={styles.actionCount}>
                    {nestedCount}
                  </Text>
                )}
              </Pressable>
              <Pressable
                style={styles.action}
                onPress={() => onRepost?.(reply)}
                hitSlop={6}
              >
                <Icon
                  name="arrow.2.squarepath"
                  size={16}
                  tintColor={theme.textMuted}
                />
              </Pressable>
            </View>
            <View style={styles.actionsRight}>
              <Pressable hitSlop={6} onPress={() => onBookmark?.(reply)}>
                <Icon name="bookmark" size={16} tintColor={theme.textMuted} />
              </Pressable>
              <Pressable hitSlop={6} onPress={() => onShare?.(reply)}>
                <Icon name="paperplane" size={16} tintColor={theme.textMuted} />
              </Pressable>
            </View>
          </View>

          {reply.replies?.map((child) => (
            <ReplyItem
              key={child.id}
              reply={child}
              depth={depth + 1}
              onLike={onLike}
              onReply={onReply}
              onRepost={onRepost}
              onBookmark={onBookmark}
              onShare={onShare}
              onMore={onMore}
            />
          ))}
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  top: {
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  nested: {
    position: 'relative',
    marginTop: 12,
  },
  threadLine: {
    position: 'absolute',
    left: AVATAR_SIZE / 2 - 1,
    top: -16,
    height: 16,
    width: 1.5,
    backgroundColor: colors.light.border,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  content: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  name: {
    fontSize: 14,
  },
  time: {
    flex: 1,
  },
  text: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 10,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  actionsLeft: {
    flexDirection: 'row',
    gap: 18,
  },
  actionsRight: {
    flexDirection: 'row',
    gap: 18,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  actionCount: {
    fontSize: 12,
  },
})
