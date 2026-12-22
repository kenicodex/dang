import React from 'react'
import { useTheme } from '@/hooks/use-theme'
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native'
import { Icon } from '@/components/ui/Icon'
import { Sheet } from '@/components/ui/Sheet'

import { Text } from '@/components/ui/Text'
import { Button } from '@/components/ui/Button'
import { colors } from '@/theme/colors'
import { shadows } from '@/theme/shadows'
import type { CourseDetail } from './courseDetail.data'

interface EnrollModalProps {
  visible: boolean
  course: CourseDetail
  onClose: () => void
  onEnroll: () => void
  /** True while the enrollment request is in flight. Shows a spinner and blocks repeat taps. */
  submitting?: boolean
}

export function EnrollModal({
  visible,
  course,
  onClose,
  onEnroll,
  submitting = false,
}: EnrollModalProps) {
  const theme = useTheme()
  const { height: windowHeight } = useWindowDimensions()
  return (
    <Sheet visible={visible} onClose={onClose} snapPoint={windowHeight * 0.75}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        style={{ maxHeight: windowHeight * 0.75 - 140 }}
      >
        <Text style={[styles.eyebrow, { color: theme.textSoft }]}>
          Enroll in this course
        </Text>
        <Text variant="h2" style={styles.courseTitle}>
          {course.title}
        </Text>

        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
        >
          <Text style={[styles.cardTitle, { color: theme.text }]}>
            What you&rsquo;ll learn
          </Text>
          {course.whatYouLearn.map((item) => (
            <View key={item} style={styles.row}>
              <View style={styles.checkBubble}>
                <Icon
                  name="checkmark"
                  size={11}
                  tintColor={colors.light.primary[600]}
                  weight="bold"
                />
              </View>
              <Text style={[styles.rowText, { color: theme.textAlt }]}>
                {item}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title="Enroll Now"
          onPress={onEnroll}
          loading={submitting}
          disabled={submitting}
          style={styles.enrollButton}
        />
      </View>
    </Sheet>
  )
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: 24,
    gap: 16,
  },
  eyebrow: {
    fontSize: 15,
  },
  courseTitle: {
    marginTop: -4,
  },
  card: {
    borderRadius: 18,
    padding: 16,
    gap: 14,
    ...shadows.sm,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '500',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  checkBubble: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.light.primary[100],
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  rowText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  enrollButton: {
    borderRadius: 999,
    backgroundColor: colors.light.primary[500],
  },
})
