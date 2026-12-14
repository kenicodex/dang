import React, { memo } from 'react'
import { useTheme } from '@/hooks/use-theme'
import { Image } from 'expo-image'
import { DimensionValue, Pressable, StyleSheet, View } from 'react-native'

import { Text } from '@/components/ui/Text'
import { colors } from '@/theme/colors'
import { shadows } from '@/theme/shadows'
import type { CourseListItem } from './learning.data'

interface CourseListCardProps {
  course: CourseListItem
  onPress?: () => void
}

function CourseListCardBase({ course, onPress }: CourseListCardProps) {
  const theme = useTheme()
  const showProgress = typeof course.progress === 'number'

  return (
    <Pressable
      style={[
        styles.card,
        { backgroundColor: theme.surface },
        { backgroundColor: theme.surface },
      ]}
      onPress={onPress}
    >
      <Image
        source={{ uri: course.coverUrl }}
        style={[
          styles.thumb,
          { backgroundColor: theme.surfaceAlt },
          { backgroundColor: theme.surfaceAlt },
        ]}
        contentFit="cover"
      />
      <View style={styles.info}>
        <Text variant="h3" style={styles.title} numberOfLines={2}>
          {course.title}
        </Text>
        <Text
          style={[styles.instructor, { color: theme.textSoft }]}
          numberOfLines={1}
        >
          {course.instructor}
        </Text>
        <View style={styles.metaRow}>
          <Text style={[styles.metaText, { color: theme.textSoft }]}>
            {course.lessonCount} Lessons
          </Text>
          <View style={styles.dot} />
          <Text style={[styles.metaText, { color: theme.textSoft }]}>
            {course.duration}
          </Text>
          {!!course.totalModules && (
            <>
              <View style={styles.dot} />
              <Text style={[styles.metaText, { color: theme.textSoft }]}>
                {course.totalModules}{' '}
                {course.totalModules === 1 ? 'module' : 'modules'}
              </Text>
            </>
          )}
        </View>

        <View style={styles.tagRow}>
          {!!course.category && (
            <View style={[styles.tag, { backgroundColor: theme.brandSoft }]}>
              <Text style={[styles.tagText, { color: theme.brandText }]}>
                {course.category}
              </Text>
            </View>
          )}
          {!!course.priceLabel && (
            <View style={[styles.tag, { backgroundColor: theme.surfaceAlt }]}>
              <Text style={[styles.tagText, { color: theme.text }]}>
                {course.priceLabel}
              </Text>
            </View>
          )}
          {!!course.certificateEnabled && (
            <View style={[styles.tag, { backgroundColor: theme.surfaceAlt }]}>
              <Text style={[styles.tagText, { color: theme.text }]}>
                Certificate
              </Text>
            </View>
          )}
        </View>

        {showProgress && (
          <View style={styles.progressRow}>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${course.progress ?? 0}%` as DimensionValue },
                ]}
              />
            </View>
            <Text style={[styles.progressText, { color: theme.textMuted }]}>
              {course.progress}%
            </Text>
          </View>
        )}
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    borderRadius: 24,
    overflow: 'hidden',
    ...shadows.sm,
  },
  thumb: {
    width: 112,
  },
  info: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    gap: 5,
  },
  title: {
    letterSpacing: -0.2,
  },
  instructor: {
    fontSize: 14,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  metaText: {
    fontSize: 13,
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: colors.light.textSoft,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  tag: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '700',
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  progressTrack: {
    flex: 1,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.light.border,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: colors.light.primary[500],
  },
  progressText: {
    fontSize: 12,
    fontWeight: '700',
    minWidth: 32,
    textAlign: 'right',
  },
})

export const CourseListCard = memo(CourseListCardBase)
