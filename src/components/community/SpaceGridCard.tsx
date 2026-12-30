import { memo, useState } from 'react'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { Pressable, StyleSheet, View } from 'react-native'

import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'
import { colors } from '@/theme/colors'
import type { Space } from '@/api/services/spaces.service'
import { CATEGORY_STYLE } from './spaces.data'

function formatMemberCount(count: number) {
  count = Number.isFinite(count) ? count : 0
  if (count >= 1000) return `${(count / 1000).toFixed(1)}k`
  return String(count)
}

interface SpaceGridCardProps {
  space: Omit<Space, 'type' | 'guidelines'> & {
    type?: string
    guidelines?: string | string[]
  }
  onPress?: () => void
}

/** Compact space tile for the grid view: cover on top, name and members below. */
function SpaceGridCardBase({ space, onPress }: SpaceGridCardProps) {
  const theme = useTheme()
  const [coverFailed, setCoverFailed] = useState(false)
  const style = CATEGORY_STYLE[space.category ?? ''] ?? {
    gradient: [colors.light.primary[300], colors.light.primary[700]] as [
      string,
      string,
    ],
    emoji: space.emoji ?? '💬',
  }

  return (
    <Pressable
      style={[styles.card, { backgroundColor: theme.surface }]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Open space ${space.name}`}
    >
      {space.coverImageUrl && !coverFailed ? (
        <Image
          source={{ uri: space.coverImageUrl }}
          style={styles.cover}
          contentFit="cover"
          onError={() => setCoverFailed(true)}
        />
      ) : (
        <LinearGradient colors={style.gradient} style={styles.cover}>
          <Text style={styles.coverEmoji}>{style.emoji}</Text>
        </LinearGradient>
      )}
      <View style={styles.body}>
        <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
          {space.name}
        </Text>
        <Text
          style={[styles.meta, { color: theme.textMuted }]}
          numberOfLines={1}
        >
          {formatMemberCount(space.memberCount)} members
        </Text>
      </View>
    </Pressable>
  )
}

export const SpaceGridCard = memo(SpaceGridCardBase)

const styles = StyleSheet.create({
  card: {
    width: '48%',
    borderRadius: 18,
    overflow: 'hidden',
  },
  cover: {
    height: 110,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverEmoji: {
    fontSize: 34,
  },
  body: {
    padding: 10,
    gap: 2,
  },
  name: {
    fontSize: 14,
    fontWeight: '700',
  },
  meta: {
    fontSize: 12,
  },
})
