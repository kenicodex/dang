import React, { useState } from 'react'
import { useTheme } from '@/hooks/use-theme'
import { Pressable, StyleSheet, View } from 'react-native'
import { Icon } from '@/components/ui/Icon'

import { Text } from '@/components/ui/Text'
import { colors } from '@/theme/colors'
import type { CourseLesson, CourseModule } from './courseDetail.data'

interface ModuleAccordionProps {
  modules: CourseModule[]
  enrolled?: boolean
  completedLessonIds?: string[]
  onSelectLesson?: (lesson: CourseLesson) => void
  defaultExpandedId?: string
}

export function ModuleAccordion({
  modules,
  enrolled,
  completedLessonIds = [],
  onSelectLesson,
  defaultExpandedId,
}: ModuleAccordionProps) {
  const theme = useTheme()
  const [expandedId, setExpandedId] = useState(defaultExpandedId)

  return (
    <View style={styles.list}>
      {modules.map((module) => {
        const expanded = expandedId === module.id
        return (
          <View
            key={module.id}
            style={[
              styles.module,
              { backgroundColor: theme.surface },
              { backgroundColor: theme.surface },
            ]}
          >
            <Pressable
              style={styles.moduleHeader}
              onPress={() => setExpandedId(expanded ? undefined : module.id)}
            >
              <View style={styles.moduleHeaderText}>
                <Text style={[styles.moduleTitle, { color: theme.text }]}>
                  {module.title}
                </Text>
                <Text style={[styles.moduleMeta, { color: theme.textMuted }]}>
                  {module.lessonCount} Lessons
                </Text>
              </View>
              <Icon
                name={expanded ? 'chevron.up' : 'chevron.down'}
                size={14}
                tintColor={theme.textSoft}
              />
            </Pressable>

            {expanded && (
              <View
                style={[styles.lessonList, { borderTopColor: theme.borderAlt }]}
              >
                {module.lessons.map((lesson) => {
                  const completed = completedLessonIds.includes(lesson.id)
                  return (
                    <Pressable
                      key={lesson.id}
                      style={[
                        styles.lessonRow,
                        { backgroundColor: theme.brandSoft },
                      ]}
                      onPress={() => onSelectLesson?.(lesson)}
                    >
                      <Icon
                        name="play.circle"
                        size={20}
                        tintColor={colors.light.primary[500]}
                      />
                      <Text
                        style={[styles.lessonTitle, { color: theme.text }]}
                        numberOfLines={1}
                      >
                        {lesson.title}
                      </Text>
                      {enrolled ? (
                        <Icon
                          name={completed ? 'checkmark.circle.fill' : 'circle'}
                          size={18}
                          tintColor={completed ? theme.success : theme.border}
                        />
                      ) : (
                        <Icon
                          name="arrow.down.circle"
                          size={18}
                          tintColor={theme.textSoft}
                        />
                      )}
                    </Pressable>
                  )
                })}
              </View>
            )}
          </View>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  list: {
    gap: 10,
  },
  module: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  moduleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  moduleHeaderText: {
    flex: 1,
  },
  moduleTitle: {
    fontSize: 15,
    fontWeight: '500',
  },
  moduleMeta: {
    fontSize: 12,
    marginTop: 2,
  },
  lessonList: {
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  lessonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderRadius: 12,
    paddingHorizontal: 12,
    marginTop: 8,
  },
  lessonTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
  },
})
