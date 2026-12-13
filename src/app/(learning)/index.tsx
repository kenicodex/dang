import { LoadingState } from '@/components/ui/ContentState'
import { useTheme } from '@/hooks/use-theme'
import { comingSoon } from '@/components/ui/comingSoon'
import { BackButton } from '@/components/ui/BackButton'
import { useMemo, useState } from 'react'
import { useRouter } from 'expo-router'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { Icon } from '@/components/ui/Icon'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Text } from '@/components/ui/Text'
import { FilterChips, Tabs } from '@/components/ui'
import {
  CATEGORIES,
  FeaturedCourseCard,
  CourseListCard,
  MY_COURSES_FILTERS,
  type CourseListItem,
} from '@/components/learning'
import { useCourses } from '@/api/hooks'
import { useLearningStore } from '@/store'
import { usePullToRefresh } from '@/hooks/usePullToRefresh'

type HubTab = 'discover' | 'myCourses'

export default function LearningHubScreen() {
  const theme = useTheme()
  const { refreshControl } = usePullToRefresh()
  const router = useRouter()
  const [tab, setTab] = useState<HubTab>('discover')
  const [category, setCategory] = useState(CATEGORIES[0])
  const [myCoursesFilter, setMyCoursesFilter] = useState(MY_COURSES_FILTERS[0])

  const coursesQuery = useCourses()
  const enrolledCourseIds = useLearningStore((s) => s.enrolledCourseIds)
  const allCourses: CourseListItem[] = (coursesQuery.data?.items ?? []).map(
    (course) => ({ ...course, coverUrl: course.coverUrl ?? '' }),
  )
  const featuredCourse = allCourses[0]

  const discoverCourses = useMemo(
    () =>
      allCourses.filter(
        (course) => category === 'All' || course.category === category,
      ),
    [allCourses, category],
  )

  const myCourses = useMemo(
    () =>
      allCourses
        .filter((course) => enrolledCourseIds.includes(course.id))
        .filter((course) => {
          if (myCoursesFilter === 'Ongoing') return (course.progress ?? 0) < 100
          if (myCoursesFilter === 'Completed') return course.progress === 100
          return true
        }),
    [allCourses, enrolledCourseIds, myCoursesFilter],
  )

  const goToCourse = (id: string) => router.push(`/(learning)/course/${id}`)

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

      <Tabs
        tabs={[
          { value: 'discover', label: 'Discover' },
          { value: 'myCourses', label: 'My Courses' },
        ]}
        value={tab}
        onChange={setTab}
        style={styles.tabRow}
      />

      {tab === 'discover' ? (
        <ScrollView
          refreshControl={refreshControl}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {featuredCourse && (
            <FeaturedCourseCard
              course={featuredCourse}
              onPress={() => goToCourse(featuredCourse.id)}
            />
          )}

          <FilterChips
            chips={CATEGORIES.map((c) => ({ value: c, label: c }))}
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
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <FilterChips
            chips={MY_COURSES_FILTERS.map((c) => ({ value: c, label: c }))}
            value={myCoursesFilter}
            onChange={setMyCoursesFilter}
          />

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
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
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
