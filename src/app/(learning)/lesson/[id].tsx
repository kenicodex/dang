import { PageLoading, PageNotFound } from '@/components/ui/PageStates'
import { useTheme } from '@/hooks/use-theme'
import { useState } from 'react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Image } from 'expo-image'
import { Icon } from '@/components/ui/Icon'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'

import { Text } from '@/components/ui/Text'
import { SwipeTabs } from '@/components/ui/SwipeTabs'
import { EmptyState } from '@/components/ui/EmptyState'
import {
  buildLessonContext,
  toCourseDetail,
  type CourseDetailApi,
  ContentBlocks,
  PrevNextBar,
} from '@/components/learning'
import {
  useCompleteLesson,
  useCourse,
  useCourses,
  useEnrollments,
  useLesson,
  useWatchedLessons,
} from '@/api/hooks'
import { ApiError } from '@/api/client'
import { useUIStore } from '@/store/useUIStore'
import { colors } from '@/theme/colors'
import { shadows } from '@/theme/shadows'

type LessonTab = 'content' | 'resources'

export default function LessonPlayerScreen() {
  const theme = useTheme()
  const { id, courseId } = useLocalSearchParams<{
    id: string
    courseId?: string
  }>()
  const router = useRouter()
  const insets = useSafeAreaInsets()

  const coursesQuery = useCourses()
  const courseQuery = useCourse(courseId ?? '')
  const lessonQuery = useLesson(id)
  const enrollmentsQuery = useEnrollments()
  const watchedQuery = useWatchedLessons()
  const completeLesson = useCompleteLesson()
  const showToast = useUIStore((s) => s.showToast)

  const [tab, setTab] = useState<LessonTab>('content')

  const listCourse = coursesQuery.data?.find((c) => c.id === courseId)
  const courseDetail = listCourse
    ? toCourseDetail(
        listCourse,
        courseQuery.data as CourseDetailApi | undefined,
      )
    : undefined
  const context = courseDetail
    ? buildLessonContext(courseDetail, id)
    : undefined
  const completedLessonIds = (watchedQuery.data?.items ?? []).map((l) => l.id)
  const enrollment = (enrollmentsQuery.data ?? []).find(
    (e) => e.courseId === courseId,
  )

  if (!context) {
    if (coursesQuery.isPending || courseQuery.isPending) return <PageLoading />
    return (
      <PageNotFound
        title="Lesson not found"
        description="This lesson may have moved or been removed."
      />
    )
  }

  const { course, index, prevLesson, nextLesson } = context
  // The lesson endpoint carries the content, which the course outline may not.
  const apiContent = (lessonQuery.data as { content?: string } | undefined)
    ?.content
  const lesson = apiContent
    ? {
        ...context.lesson,
        content: [{ type: 'paragraph' as const, text: apiContent }],
      }
    : context.lesson
  const completed = completedLessonIds.includes(lesson.id)

  const goTo = (lessonId: string) =>
    router.replace(`/(learning)/lesson/${lessonId}?courseId=${courseId}` as any)

  const handleToggleComplete = () => {
    if (completed) return
    if (!enrollment) {
      showToast('Enroll in this course to track your progress.', 'info')
      return
    }
    completeLesson.mutate(
      { enrollmentId: enrollment.id, lessonId: lesson.id },
      {
        onSuccess: () => {
          const courseLessonIds = course.modules.flatMap((m) =>
            m.lessons.map((l) => l.id),
          )
          const willBeComplete = courseLessonIds.every(
            (lid) => lid === lesson.id || completedLessonIds.includes(lid),
          )
          if (willBeComplete) {
            router.replace(
              `/(learning)/course/${course.id}?justCompleted=1` as any,
            )
          }
        },
        onError: (e) =>
          showToast(
            e instanceof ApiError ? e.message : "Couldn't save your progress.",
            'error',
          ),
      },
    )
  }

  const lessonHeader = (
    <>
      {lesson.coverUrl ? (
        <Image
          source={{ uri: lesson.coverUrl }}
          style={[
            styles.hero,
            { backgroundColor: theme.surfaceAlt },
            { backgroundColor: theme.surfaceAlt },
          ]}
          contentFit="cover"
        />
      ) : (
        <View
          style={[
            styles.heroEmpty,
            { backgroundColor: theme.surfaceAlt },
            { backgroundColor: theme.surfaceAlt },
          ]}
        >
          <View
            style={[
              styles.playCircle,
              { backgroundColor: theme.surface },
              { backgroundColor: theme.surface },
            ]}
          >
            <Icon name="play.fill" size={18} tintColor={theme.textSoft} />
          </View>
          <EmptyState compact title="No video content available" />
        </View>
      )}

      <Pressable
        style={[styles.completeButton, completed && styles.completeButtonDone]}
        onPress={handleToggleComplete}
      >
        {completed && (
          <Icon
            name="checkmark"
            size={14}
            tintColor={colors.light.primary[600]}
            weight="bold"
          />
        )}
        <Text
          style={[
            styles.completeButtonText,
            completed && styles.completeButtonTextDone,
          ]}
        >
          {completed ? 'Completed' : 'Mark as completed'}
        </Text>
      </Pressable>
    </>
  )

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: theme.bgAlt },
        { backgroundColor: theme.bgAlt },
      ]}
      edges={['top']}
    >
      <View style={styles.header}>
        <Pressable
          style={[
            styles.iconButton,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
          onPress={() => router.back()}
        >
          <Icon name="chevron.left" size={18} tintColor={theme.text} />
        </Pressable>
        <Text variant="h3" style={styles.headerTitle}>
          Lesson {index + 1}
        </Text>
        <View
          style={[
            styles.iconButton,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
        />
      </View>

      <SwipeTabs
        tabs={[
          { value: 'content', label: 'Content' },
          { value: 'resources', label: 'Resources' },
        ]}
        value={tab}
        onChange={setTab}
        style={styles.tabRow}
        header={lessonHeader}
        scrollProps={{
          contentContainerStyle: [
            styles.content,
            { paddingBottom: insets.bottom + 100 },
          ],
          showsVerticalScrollIndicator: false,
        }}
      >
        {(page) => (
          <>
            {page === 'content' &&
              (lesson.content ? (
                <View style={styles.contentCard}>
                  <Text style={[styles.lessonTitle, { color: theme.text }]}>
                    {lesson.title}
                  </Text>
                  <ContentBlocks blocks={lesson.content} />
                </View>
              ) : (
                <EmptyState
                  icon={
                    <Icon
                      name="cloud.fill"
                      size={40}
                      tintColor={colors.light.primary[300]}
                    />
                  }
                  title="No written content for this lesson"
                  description="This lesson is available as a video. Continue watching to complete the lesson."
                />
              ))}

            {page === 'resources' &&
              (lesson.resources?.length ? (
                <View style={styles.resourceList}>
                  {lesson.resources.map((resource) => (
                    <View
                      key={resource.id}
                      style={[
                        styles.resourceRow,
                        { backgroundColor: theme.surface },
                        { backgroundColor: theme.surface },
                      ]}
                    >
                      <Icon
                        name="doc.text"
                        size={16}
                        tintColor={colors.light.primary[500]}
                      />
                      <Text
                        style={[styles.resourceLabel, { color: theme.text }]}
                      >
                        {resource.label}
                      </Text>
                      <Icon
                        name="arrow.down.circle"
                        size={18}
                        tintColor={theme.textSoft}
                      />
                    </View>
                  ))}
                </View>
              ) : (
                <EmptyState
                  icon={
                    <Icon
                      name="cloud.fill"
                      size={40}
                      tintColor={colors.light.primary[300]}
                    />
                  }
                  title="No resources available"
                  description="This lesson doesn't include any additional resources."
                />
              ))}
          </>
        )}
      </SwipeTabs>

      <View style={[styles.navBarWrap, { bottom: insets.bottom + 20 }]}>
        <PrevNextBar
          onPrevious={prevLesson ? () => goTo(prevLesson.id) : undefined}
          onNext={nextLesson ? () => goTo(nextLesson.id) : undefined}
        />
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  notFound: {
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
  },
  content: {
    paddingHorizontal: 20,
    gap: 16,
  },
  hero: {
    width: '100%',
    aspectRatio: 16 / 10,
    borderRadius: 18,
  },
  heroEmpty: {
    width: '100%',
    aspectRatio: 16 / 10,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  playCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroEmptyText: {
    fontSize: 13,
  },
  completeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.light.text,
    borderRadius: 999,
    paddingVertical: 16,
  },
  completeButtonDone: {
    backgroundColor: colors.light.primary[50],
  },
  completeButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.light.neutral.white,
  },
  completeButtonTextDone: {
    color: colors.light.primary[600],
  },
  tabRow: {
    marginTop: -4,
  },
  contentCard: {
    gap: 14,
  },
  lessonTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  resourceList: {
    gap: 10,
  },
  resourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    padding: 14,
    ...shadows.sm,
  },
  resourceLabel: {
    flex: 1,
    fontSize: 14,
  },
  navBarWrap: {
    position: 'absolute',
    left: 20,
    right: 20,
  },
})
