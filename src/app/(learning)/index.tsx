import { PageEnter } from '@/components/ui/PageEnter'
import { comingSoon } from '@/components/ui/comingSoon'
import { LoadingState } from '@/components/ui/ContentState'
import { BackButton } from '@/components/ui/BackButton'
import { Icon } from '@/components/ui/Icon'
import { useTheme } from '@/hooks/use-theme'
import { useRouter } from 'expo-router'
import { useMemo, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'

import { useContinueWatching, useCourses, useEnrollments } from '@/api/hooks'
import {
  CourseListCard,
  FeaturedCourseCard,
  MY_COURSES_FILTERS,
  type CourseListItem,
} from '@/components/learning'
import { FilterChips } from '@/components/ui'
import { SwipeTabs } from '@/components/ui/SwipeTabs'
import { Text } from '@/components/ui/Text'
import { usePullToRefresh } from '@/hooks/usePullToRefresh'

type HubTab = 'discover' | 'myCourses'

export default function LearningHubScreen() {
  const theme = useTheme()
  const { refreshControl } = usePullToRefresh()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const [tab, setTab] = useState<HubTab>('discover')
  const [category, setCategory] = useState('All')
  const [myCoursesFilter, setMyCoursesFilter] = useState(MY_COURSES_FILTERS[0])

  const coursesQuery = useCourses()
  // The server filters enrollments by status: 'ongoing' or 'completed', or all when unset.
  const enrollmentStatus =
    myCoursesFilter === 'Ongoing'
      ? 'ongoing'
      : myCoursesFilter === 'Completed'
        ? 'completed'
        : undefined
  const enrollmentsQuery = useEnrollments(enrollmentStatus)
  const continueQuery = useContinueWatching()
  const enrollmentByCourse = new Map(
    (enrollmentsQuery.data ?? [])
      .filter((e) => typeof e.courseId === 'string')
      .map((e) => [e.courseId as string, e]),
  )
  const allCourses: CourseListItem[] = (coursesQuery.data ?? []).map(
    (course) => ({ ...course, coverUrl: course.coverUrl ?? '' }),
  )
  // Categories come from the courses themselves, so every category the API uses is listed.
  const categories = useMemo(
    () => [
      'All',
      ...Array.from(new Set(allCourses.map((c) => c.category).filter(Boolean))),
    ],
    [allCourses],
  )
  const featuredCourse = allCourses[0]

  const discoverCourses = useMemo(
    () =>
      allCourses.filter(
        (course) => category === 'All' || course.category === category,
      ),
    [allCourses, category],
  )

  const myCourses = allCourses
    .filter((course) => enrollmentByCourse.has(course.id))
    .map((course) => ({
      ...course,
      progress: enrollmentByCourse.get(course.id)?.progress ?? course.progress,
    }))

  const goToCourse = (id: string) => router.push(`/(learning)/course/${id}`)

  return (
    <PageEnter>
      <SafeAreaView
        style={[
          styles.safeArea,
          { backgroundColor: theme.bgAlt },
          { backgroundColor: theme.bgAlt },
        ]}
        edges={['top']}
      >
        <View style={styles.header}>
          <BackButton />
          <Text variant="h2" style={styles.headerTitle}>
            Learning Hub
          </Text>
          <Pressable
            style={[
              styles.searchButton,
              { backgroundColor: theme.surface },
              { backgroundColor: theme.surface },
            ]}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Search courses"
            onPress={() => comingSoon('Course search')}
          >
            <Icon name="magnifyingglass" size={18} tintColor={theme.text} />
          </Pressable>
        </View>

        <SwipeTabs
          tabs={[
            { value: 'discover', label: 'Discover' },
            { value: 'myCourses', label: 'My Courses' },
          ]}
          value={tab}
          onChange={setTab}
          style={styles.tabRow}
        >
          {(page) => (
            <>
              {page === 'discover' ? (
                <ScrollView
                  refreshControl={refreshControl}
                  keyboardShouldPersistTaps="handled"
                  contentContainerStyle={[
                    styles.content,
                    { paddingBottom: insets.bottom + 110 },
                  ]}
                  showsVerticalScrollIndicator={false}
                >
                  {featuredCourse && (
                    <FeaturedCourseCard
                      course={featuredCourse}
                      onPress={() => goToCourse(featuredCourse.id)}
                    />
                  )}

                  <FilterChips
                    chips={categories.map((c) => ({ value: c, label: c }))}
                    value={category}
                    onChange={setCategory}
                  />

                  <View style={styles.list}>
                    {coursesQuery.isLoading && (
                      <LoadingState variant="card" count={3} />
                    )}
                    {discoverCourses.map((course) => (
                      <CourseListCard
                        key={course.id}
                        course={course}
                        onPress={() => goToCourse(course.id)}
                      />
                    ))}
                  </View>
                </ScrollView>
              ) : (
                <ScrollView
                  refreshControl={refreshControl}
                  keyboardShouldPersistTaps="handled"
                  contentContainerStyle={[
                    styles.content,
                    { paddingBottom: insets.bottom + 110 },
                  ]}
                  showsVerticalScrollIndicator={false}
                >
                  <FilterChips
                    chips={MY_COURSES_FILTERS.map((c) => ({
                      value: c,
                      label: c,
                    }))}
                    value={myCoursesFilter}
                    onChange={setMyCoursesFilter}
                  />

                  <Pressable
                    style={[
                      styles.certificatesRow,
                      { backgroundColor: theme.surface },
                    ]}
                    accessibilityRole="button"
                    onPress={() => router.push('/(learning)/certificates')}
                  >
                    <Icon name="star" size={16} tintColor={theme.text} />
                    <Text variant="label">My certificates</Text>
                  </Pressable>

                  {(continueQuery.data ?? []).length > 0 && (
                    <View style={styles.continueSection}>
                      <Text variant="h3">Continue watching</Text>
                      {(continueQuery.data ?? []).map((lesson) => (
                        <Pressable
                          key={lesson.id}
                          style={[
                            styles.continueRow,
                            { backgroundColor: theme.surface },
                          ]}
                          accessibilityRole="button"
                          onPress={() =>
                            router.push(`/(learning)/lesson/${lesson.id}`)
                          }
                        >
                          <Text variant="label">{lesson.title}</Text>
                        </Pressable>
                      ))}
                    </View>
                  )}

                  <View style={styles.list}>
                    {coursesQuery.isLoading && (
                      <LoadingState variant="card" count={3} />
                    )}
                    {myCourses.map((course) => (
                      <CourseListCard
                        key={course.id}
                        course={course}
                        onPress={() => goToCourse(course.id)}
                      />
                    ))}
                  </View>
                </ScrollView>
              )}
            </>
          )}
        </SwipeTabs>
      </SafeAreaView>
    </PageEnter>
  )
}

const styles = StyleSheet.create({
  certificatesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    padding: 14,
  },
  continueSection: {
    gap: 8,
  },
  continueRow: {
    borderRadius: 14,
    padding: 14,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
  },
  searchButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabRow: {
    marginTop: 20,
    paddingHorizontal: 20,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
    gap: 16,
  },
  list: {
    gap: 14,
  },
})
