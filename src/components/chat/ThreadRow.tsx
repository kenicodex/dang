import { useTheme } from '@/hooks/use-theme'
import { memo } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { Icon } from '@/components/ui/Icon'

import { Avatar } from '@/components/ui/Avatar'
import { Text } from '@/components/ui/Text'
import { colors } from '@/theme/colors'
import type { ChatThreadSummary } from '@/types/chat'
import { initialsOf } from '@/lib/initials'

interface ThreadRowProps {
  thread: ChatThreadSummary
  onPress?: () => void
}

function ThreadRowBase({ thread, onPress }: ThreadRowProps) {
  const theme = useTheme()
  if (thread.circle) {
    return <CircleThreadRow thread={thread} onPress={onPress} />
  }

  return (
    <Pressable
      style={[
        styles.row,
        { backgroundColor: theme.surface, borderBottomColor: theme.border },
      ]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Open chat with ${thread.title}`}
    >
      <View style={styles.avatarWrap}>
        {thread.memberAvatars ? (
          <View style={styles.stack}>
            {thread.memberAvatars.slice(0, 3).map((uri, i) => (
              <Avatar
                key={uri + i}
                uri={uri}
                size="sm"
                style={[
                  [styles.stackAvatar, { borderColor: theme.bg }],
                  i > 0 && styles.stackAvatarOverlap,
                ]}
              />
            ))}
          </View>
        ) : (
          <Avatar
            uri={thread.avatarUrl}
            initials={initialsOf(thread.title)}
            size="lg"
          />
        )}
        {thread.isOnline && (
          <View
            style={[
              styles.onlineDot,
              { backgroundColor: theme.success, borderColor: theme.bg },
            ]}
          />
        )}
      </View>

      <View style={styles.info}>
        <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
          {thread.title}
        </Text>
        <Text
          style={[styles.preview, { color: theme.textMuted }]}
          numberOfLines={1}
        >
          {thread.preview}
        </Text>
      </View>

      <View style={styles.meta}>
        <Text style={[styles.time, { color: theme.textSoft }]}>
          {thread.time}
        </Text>
        {!!thread.unreadCount && (
          <View style={styles.unreadBadge}>
            <Text style={styles.unreadBadgeText}>{thread.unreadCount}</Text>
          </View>
        )}
      </View>
    </Pressable>
  )
}

function CircleThreadRow({ thread, onPress }: ThreadRowProps) {
  const theme = useTheme()
  return (
    <Pressable
      style={styles.circleCard}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Open ${thread.title}`}
    >
      {thread.memberAvatars ? (
        <View style={[styles.stack, styles.circleStack]}>
          {thread.memberAvatars.slice(0, 3).map((uri, i) => (
            <Avatar
              key={uri + i}
              uri={uri}
              size="md"
              style={[
                [styles.stackAvatar, { borderColor: theme.bg }],
                i > 0 && styles.stackAvatarOverlap,
              ]}
            />
          ))}
        </View>
      ) : (
        <Avatar
          uri={thread.avatarUrl}
          initials={initialsOf(thread.title)}
          size="lg"
        />
      )}

      <View style={styles.circleInfo}>
        <View style={styles.circleTitleRow}>
          <Text style={[styles.name, styles.cardText]}>{thread.title}</Text>
          {thread.circle?.isPrivate && (
            <View style={styles.privatePill}>
              <Icon
                name="lock.fill"
                size={10}
                tintColor={colors.light.primary[600]}
              />
              <Text style={styles.privatePillText}>Private</Text>
            </View>
          )}
        </View>
        <Text style={styles.hostedBy} numberOfLines={1}>
          Hosted by {thread.circle?.hostedBy}
        </Text>
        <Text
          style={[styles.circleDescription, styles.cardTextMuted]}
          numberOfLines={2}
        >
          {thread.circle?.description}
        </Text>
      </View>

      <Icon name="chevron.right" size={16} tintColor={colors.light.textSoft} />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  avatarWrap: {
    position: 'relative',
  },
  stack: {
    flexDirection: 'row',
    width: 44,
  },
  circleStack: {
    width: 76,
  },
  stackAvatar: {
    borderWidth: 2,
  },
  stackAvatarOverlap: {
    marginLeft: -14,
  },
  onlineDot: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
  },
  info: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
  },
  preview: {
    fontSize: 13,
  },
  meta: {
    alignItems: 'flex-end',
    gap: 6,
  },
  time: {
    fontSize: 12,
  },
  unreadBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.light.primary[500],
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  unreadBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.light.neutral.white,
  },
  // The group card keeps a light background, so its text keeps the light-mode colors in dark mode.
  cardText: {
    color: colors.light.text,
  },
  cardTextMuted: {
    color: colors.light.textMuted,
  },
  circleCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: colors.light.primary[50],
    borderRadius: 18,
    padding: 14,
    marginBottom: 4,
  },
  circleInfo: {
    flex: 1,
    gap: 3,
  },
  circleTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  privatePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.light.primary[100],
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  privatePillText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.light.primary[600],
  },
  hostedBy: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.light.primary[500],
  },
  circleDescription: {
    fontSize: 12,
    lineHeight: 17,
  },
})

export const ThreadRow = memo(ThreadRowBase)
