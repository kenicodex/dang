import React from 'react'
import { useTheme } from '@/hooks/use-theme'
import { Pressable, StyleSheet, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { Image } from 'expo-image'
import { Icon } from '@/components/ui/Icon'

import { Text } from '@/components/ui/Text'
import { colors } from '@/theme/colors'
import type { FeaturedCourse } from './learning.data'

interface FeaturedCourseCardProps {
  course: FeaturedCourse & { coverUrl?: string | null }
  onPress?: () => void
}

export function FeaturedCourseCard({
  course,
  onPress,
}: FeaturedCourseCardProps) {
  const theme = useTheme()
  return (
    <Pressable
      style={[styles.card, { backgroundColor: colors.light.neutral.white }]}
      onPress={onPress}
    >
      <View style={styles.cover}>
        {course.coverUrl ? (
          <Image
            source={{ uri: course.coverUrl }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
          />
        ) : (
          <LinearGradient
            colors={['#3f3f45', '#0a0a0c']}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        )}
        {course.coverUrl && (
          <LinearGradient
            colors={['rgba(0,0,0,0.05)', 'rgba(0,0,0,0.55)']}
            style={StyleSheet.absoluteFill}
          />
        )}
        <View style={styles.badges}>
          <View
            style={[
              styles.featuredBadge,
              { backgroundColor: colors.light.neutral.white },
            ]}
          >
            <Icon
              name="star.fill"
              size={10}
              tintColor={colors.light.primary[600]}
            />
            <Text style={styles.featuredBadgeText}>Featured</Text>
          </View>
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryBadgeText}>{course.category}</Text>
          </View>
        </View>
        <View style={styles.titleBlock}>
          <Text style={styles.title} numberOfLines={2}>
            {course.title}
          </Text>
          <Text style={styles.instructor}>{course.instructor}</Text>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={[styles.meta, { color: theme.textMuted }]}>
          {course.lessonCount} Lessons · {course.duration}
        </Text>
        {course.certificate && (
          <View style={styles.certRow}>
            <Icon name="rosette" size={13} tintColor={theme.warning} />
            <Text style={[styles.certText, { color: theme.warning }]}>
              Certificate Included
            </Text>
          </View>
        )}
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  cover: {
    height: 140,
    overflow: 'hidden',
    padding: 16,
    justifyContent: 'space-between',
  },
  badges: {
    gap: 8,
    alignItems: 'flex-start',
  },
  featuredBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  featuredBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.light.primary[600],
  },
  categoryBadge: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  categoryBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.85)',
  },
  titleBlock: {
    alignSelf: 'stretch',
  },
  title: {
    fontSize: 20,
    fontWeight: '500',
    color: colors.light.neutral.white,
    marginBottom: 4,
  },
  instructor: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.7)',
    flexShrink: 1,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  meta: {
    fontSize: 13,
  },
  certRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  certText: {
    fontSize: 13,
    fontWeight: '600',
  },
})
