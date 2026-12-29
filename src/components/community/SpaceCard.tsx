import { useTheme } from '@/hooks/use-theme'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { memo, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'

import type { Space } from '@/api/services/spaces.service'
import { Avatar } from '@/components/ui/Avatar'
import { Text } from '@/components/ui/Text'
import { colors } from '@/theme/colors'
import { CATEGORY_STYLE } from './spaces.data'

function formatMemberCount(count: number) {
  count = Number.isFinite(count) ? count : 0
  if (count >= 1000) return `${(count / 1000).toFixed(1)}k`
  return String(count)
}

interface SpaceCardProps {
  /** `type` is required by the API but not always returned, so it is optional here. */
  space: Omit<Space, 'type' | 'guidelines'> & {
    type?: string
    guidelines?: string | string[]
  }
  newCount?: number
  onPress?: () => void
}

function SpaceCardBase({ space, newCount, onPress }: SpaceCardProps) {
  // A cover that fails to load falls back to the placeholder instead of a blank tile.
  const [coverFailed, setCoverFailed] = useState(false)
  const theme = useTheme()
  const style = CATEGORY_STYLE[space.category ?? ''] ?? {
    gradient: [colors.light.primary[300], colors.light.primary[700]] as [
      string,
      string,
    ],
    emoji: space.emoji ?? '💬',
  }

  return (
    <Pressable
      style={[
        styles.card,
        { backgroundColor: theme.surface },
        { backgroundColor: theme.surface },
      ]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Open space ${space.name}`}
    >
      {space.coverImageUrl && !coverFailed ? (
        <Image
          source={{ uri: space.coverImageUrl }}
          onError={() => setCoverFailed(true)}
          style={[
            styles.thumb,
            { backgroundColor: theme.surfaceAlt },
            { backgroundColor: theme.surfaceAlt },
          ]}
          contentFit="cover"
        />
      ) : (
        <LinearGradient
          colors={style.gradient}
          style={[
            styles.thumb,
            { backgroundColor: theme.surfaceAlt },
            { backgroundColor: theme.surfaceAlt },
          ]}
        >
          <Text style={styles.thumbEmoji}>{style.emoji}</Text>
        </LinearGradient>
      )}

      <View style={styles.info}>
        <Text variant="h3" style={styles.name}>
          {space.name}
        </Text>
        <Text style={[styles.members, { color: theme.textMuted }]}>
          {formatMemberCount(space.memberCount)} members
        </Text>
        <Text style={[styles.category, { color: theme.textSoft }]}>
          {space.category}
        </Text>

        <View style={styles.avatarRow}>
          {(space.memberAvatars ?? []).slice(0, 4).map((initials, i) => (
            <View
              key={initials + i}
              style={[
                [styles.avatarWrap, { borderColor: theme.surface }],
                i > 0 && styles.avatarOverlap,
              ]}
            >
              <Avatar initials={initials} size="xs" />
            </View>
          ))}
        </View>
      </View>

      {!!newCount && (
        <View style={styles.newBadge}>
          <Text style={styles.newBadgeText}>{newCount} NEW</Text>
        </View>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    borderRadius: 20,
    padding: 12,
    gap: 14,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  thumb: {
    width: 88,
    height: 108,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbEmoji: {
    fontSize: 30,
  },
  info: {
    flex: 1,
    justifyContent: 'center',
    gap: 2,
  },
  name: {
    fontSize: 18,
  },
  members: {
    fontSize: 13,
  },
  category: {
    fontSize: 13,
    marginBottom: 6,
  },
  avatarRow: {
    flexDirection: 'row',
  },
  avatarWrap: {
    borderRadius: 999,
    borderWidth: 2,
  },
  avatarOverlap: {
    marginLeft: -8,
  },
  newBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: colors.light.primary[100],
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  newBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.light.primary[700],
  },
})

export const SpaceCard = memo(SpaceCardBase)
