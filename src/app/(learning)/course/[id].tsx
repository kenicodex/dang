import { Icon } from '@/components/ui/Icon'
import {
  PageError,
  PageLoading,
  PageNotFound,
} from '@/components/ui/PageStates'
import { comingSoon } from '@/components/ui/comingSoon'
import { useTheme } from '@/hooks/use-theme'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useMemo, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'

import { ApiError } from '@/api/client'
import {
  useBuyCourse,
  useCertificates,
  useCourse,
  useCourses,
  useEnrollInCourse,
  useEnrollments,
  useWatchedLessons,
} from '@/api/hooks'
import {
  CertificatePreview,
  countCourseLessons,
  CourseCompleteSheet,
  CourseCover,
  EnrollModal,
  ModuleAccordion,
  SessionListCard,
  toCourseDetail,
  type CourseDetailApi,
  type CourseLesson,
  type CourseResource,
  type SessionEntry,
  type SessionStatus,
} from '@/components/learning'
import { Avatar } from '@/components/ui/Avatar'
import { CheckoutWebView } from '@/components/payments/CheckoutWebView'
import { EmptyState } from '@/components/ui/EmptyState'
import { FilterChips } from '@/components/ui/FilterChips'
import { SwipeTabs } from '@/components/ui/SwipeTabs'
import { Text } from '@/components/ui/Text'
import { usePullToRefresh } from '@/hooks/usePullToRefresh'
import { initialsOf } from '@/lib/initials'
import { useAuthStore } from '@/store'
import { useUIStore } from '@/store/useUIStore'
import { colors } from '@/theme/colors'
import { shadows } from '@/theme/shadows'

type UnenrolledTab = 'information' | 'content'

// Temporarily off: paid courses cannot be bought from the app until this is re-enabled.
const PAID_ENROLLMENT_ENABLED = false
type EnrolledTab = 'content' | 'live' | 'resources' | 'information'
type SessionFilter = 'all' | SessionStatus

const SESSION_FILTERS: { value: SessionFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'live', label: 'Live' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'past', label: 'Past' },
]

export default function CourseDetailScreen() {
  const theme = useTheme()
  const { refreshControl } = usePullToRefresh()
  const { id, justCompleted } = useLocalSearchParams<{
    id: string
    justCompleted?: string
  }>()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const user = useAuthStore((s) => s.user)

  const showToast = useUIStore((s) => s.showToast)
  const coursesQuery = useCourses()
  const detailQuery = useCourse(id)
  const listCourse = coursesQuery.data?.find((c) => c.id === id)
  const course = useMemo(
    () =>
      listCourse
        ? toCourseDetail(
            listCourse,
            detailQuery.data as CourseDetailApi | undefined,
          )
        : undefined,
    [listCourse, detailQuery.data],
  )
  const enrollmentsQuery = useEnrollments()
  const watchedQuery = useWatchedLessons()
  const certificatesQuery = useCertificates()
  const enrollInCourse = useEnrollInCourse()
  const buyCourse = useBuyCourse()
  const enrollment = (enrollmentsQuery.data ?? []).find(
    (e) => e.courseId === id,
  )
  const isEnrolled = !!enrollment
  const completedLessonIds = (watchedQuery.data?.items ?? []).map((l) => l.id)
  const myCertificate = (certificatesQuery.data ?? []).find(
    (c) => c.courseId === id,
  )
  const openCertificate = () => {
    if (myCertificate)
      router.push(`/(learning)/certificate/${myCertificate.id}`)
  }

  const [unenrolledTab, setUnenrolledTab] =
    useState<UnenrolledTab>('information')
  const [enrolledTab, setEnrolledTab] = useState<EnrolledTab>('content')
  const [descriptionExpanded, setDescriptionExpanded] = useState(false)
  const [enrollModalVisible, setEnrollModalVisible] = useState(false)
  const [checkoutUrl, setCheckoutUrl] = useState<string | undefined>()
  const [sessionFilter, setSessionFilter] = useState<SessionFilter>('all')
  const [completeSheetVisible, setCompleteSheetVisible] = useState(
    justCompleted === '1',
  )

  if (coursesQuery.isPending) return <PageLoading />
  if (coursesQuery.isError) {
    return <PageError onRetry={() => coursesQuery.refetch()} />
  }
  if (!course) {
    return (
      <PageNotFound
        title="Course not found"
        description="This course may have been removed."
        browseHref="/(learning)/courses"
        browseLabel="Browse courses"
      />
    )
  }

  const totalLessons = countCourseLessons(course)
  const completedCount = course.modules
    .flatMap((m) => m.lessons)
    .filter((l) => completedLessonIds.includes(l.id)).length
  const percentComplete =
    totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0
  const courseCompleted = totalLessons > 0 && completedCount === totalLessons

  const allResources: CourseResource[] = course.modules.flatMap((m) =>
    m.lessons.flatMap((l) => l.resources ?? []),
  )
  // No API endpoint yet linking live sessions to a course.
  const courseSessions: SessionEntry[] = []
  const filteredSessions = courseSessions.filter(
    (session) => sessionFilter === 'all' || session.status === sessionFilter,
  )

  const goToLesson = (lesson: CourseLesson) => {
    router.push(`/(learning)/lesson/${lesson.id}?courseId=${course.id}` as any)
  }

  const nextLesson = course.modules
    .flatMap((m) => m.lessons)
    .find((l) => !completedLessonIds.includes(l.id))

  const informationContent = (
    <View style={styles.tabContent}>
      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface },
          { backgroundColor: theme.surface },
        ]}
      >
        <Text style={[styles.cardTitle, { color: theme.text }]}>
          About the course
        </Text>
        <Text
          style={[styles.description, { color: theme.textAlt }]}
          numberOfLines={descriptionExpanded ? undefined : 4}
        >
          {course.description}
        </Text>
        <Pressable
          style={styles.showMoreRow}
          onPress={() => setDescriptionExpanded((v) => !v)}
        >
          <Text style={styles.showMoreText}>
            {descriptionExpanded ? 'Show less' : 'Show more'}
          </Text>
          <Icon
            name={descriptionExpanded ? 'chevron.up' : 'chevron.down'}
            size={12}
            tintColor={colors.light.primary[500]}
          />
        </Pressable>
      </View>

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
          <View key={item} style={styles.checkRow}>
            <View style={styles.checkBubble}>
              <Icon
                name="checkmark"
                size={11}
                tintColor={colors.light.primary[600]}
                weight="bold"
              />
            </View>
            <Text style={[styles.checkText, { color: theme.textAlt }]}>
              {item}
            </Text>
          </View>
        ))}
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface },
          { backgroundColor: theme.surface },
        ]}
      >
        <Text style={[styles.cardTitle, { color: theme.text }]}>
          Requirements
        </Text>
        {course.requirements.map((item, i) => (
          <View key={item} style={styles.checkRow}>
            <View style={styles.numberBubble}>
              <Text style={styles.numberText}>{i + 1}</Text>
            </View>
            <Text style={[styles.checkText, { color: theme.textAlt }]}>
              {item}
            </Text>
          </View>
        ))}
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface },
          { backgroundColor: theme.surface },
        ]}
      >
        <Text style={[styles.cardTitle, { color: theme.text }]}>
          Your Instructor
        </Text>
        <View style={styles.instructorRow}>
          <Avatar
            uri={course.instructorAvatarUrl}
            initials={initialsOf(course.instructor)}
            size="md"
          />
          <Text style={[styles.instructorName, { color: theme.text }]}>
            {course.instructor}
          </Text>
        </View>
      </View>

      {course.hasCertificate && (
        <View>
          <Text style={[styles.certificateHeading, { color: theme.text }]}>
            Earn a certificate of completion
          </Text>
          <Pressable
            disabled={!courseCompleted}
            onPress={() => openCertificate()}
          >
            <CertificatePreview
              courseTitle={course.title}
              recipientName={user?.displayName ?? ''}
              completedOn={
                courseCompleted
                  ? new Date().toLocaleDateString('en-US', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })
                  : undefined
              }
              locked={!courseCompleted}
            />
          </Pressable>
        </View>
      )}
    </View>
  )

  const contentContent = (
    <View style={styles.tabContent}>
      <Text style={[styles.cardTitle, { color: theme.text }]}>
        Course Content
      </Text>
      <ModuleAccordion
        modules={course.modules}
        enrolled={isEnrolled}
        completedLessonIds={completedLessonIds}
        onSelectLesson={goToLesson}
        defaultExpandedId={isEnrolled ? course.modules[0]?.id : undefined}
      />
      {isEnrolled &&
        course.modules.map((module) => (
          <Pressable
            key={module.id}
            style={[styles.card, { backgroundColor: theme.surface }]}
            accessibilityRole="button"
            onPress={() => router.push(`/(learning)/quiz/${module.id}`)}
          >
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              Quiz: {module.title}
            </Text>
          </Pressable>
        ))}
    </View>
  )

  const courseHeader = (
    <>
      <Text style={styles.category}>{course.category}</Text>
      <Text variant="h2" style={styles.title}>
        {course.title}
      </Text>

      <CourseCover
        coverUrl={course.coverUrl}
        style={[
          styles.hero,
          { backgroundColor: theme.surfaceAlt },
          { backgroundColor: theme.surfaceAlt },
        ]}
      />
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
        <Pressable
          style={[
            styles.iconButton,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Share course"
          onPress={() => comingSoon('Sharing courses')}
        >
          <Icon name="square.and.arrow.up" size={16} tintColor={theme.text} />
        </Pressable>
      </View>

      {isEnrolled ? (
        <SwipeTabs
          tabs={[
            { value: 'content', label: 'Content' },
            { value: 'live', label: 'Live session' },
            { value: 'resources', label: 'Resources' },
            { value: 'information', label: 'Information' },
          ]}
          value={enrolledTab}
          onChange={setEnrolledTab}
          stretch={false}
          style={styles.tabRow}
          scrollProps={{
            refreshControl: refreshControl,
            contentContainerStyle: [
              styles.content,
              { paddingBottom: insets.bottom + 100 },
            ],
          }}
          header={courseHeader}
        >
          {(page) => (
            <>
              {page === 'content' && contentContent}
              {page === 'information' && informationContent}
              {page === 'live' && (
                <View style={styles.tabContent}>
                  <FilterChips
                    chips={SESSION_FILTERS}
                    value={sessionFilter}
                    onChange={setSessionFilter}
                  />
                  {filteredSessions.length > 0 ? (
                    <View style={styles.tabContent}>
                      {filteredSessions.map((session) => (
                        <SessionListCard
                          key={session.id}
                          session={session}
                          onPress={() =>
                            router.push(
                              `/(learning)/session/${session.id}` as any,
                            )
                          }
                        />
                      ))}
                    </View>
                  ) : (
                    <EmptyState
                      title="No sessions here"
                      description="Try a different filter, or check back once new sessions are scheduled."
                    />
                  )}
                </View>
              )}
              {page === 'resources' && (
                <View style={styles.tabContent}>
                  {allResources.length > 0 ? (
                    allResources.map((resource) => (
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
                    ))
                  ) : (
                    <EmptyState
                      title="No resources available"
                      description="This course doesn't include any downloadable resources yet."
                    />
                  )}
                </View>
              )}
            </>
          )}
        </SwipeTabs>
      ) : (
        <SwipeTabs
          tabs={[
            { value: 'information', label: 'Information' },
            { value: 'content', label: 'Content' },
          ]}
          value={unenrolledTab}
          onChange={setUnenrolledTab}
          style={styles.tabRow}
          scrollProps={{
            refreshControl: refreshControl,
            contentContainerStyle: [
              styles.content,
              { paddingBottom: insets.bottom + 100 },
            ],
          }}
          header={courseHeader}
        >
          {(page) => (
            <>{page === 'information' ? informationContent : contentContent}</>
          )}
        </SwipeTabs>
      )}

      <View style={[styles.floatingButtonWrap, { bottom: insets.bottom + 20 }]}>
        <Pressable
          style={styles.floatingButton}
          onPress={() =>
            isEnrolled
              ? nextLesson && goToLesson(nextLesson)
              : setEnrollModalVisible(true)
          }
        >
          <Text style={styles.floatingButtonText}>
            {isEnrolled ? 'Continue Learning' : 'Enroll into course'}
          </Text>
        </Pressable>
      </View>

      <EnrollModal
        visible={enrollModalVisible}
        course={course}
        submitting={enrollInCourse.isPending || buyCourse.isPending}
        onClose={() => setEnrollModalVisible(false)}
        onEnroll={() => {
          const paid =
            course.isFree === false || (course.priceMinorUnits ?? 0) > 0
          const onError = (e: unknown) =>
            showToast(
              e instanceof ApiError ? e.message : "Couldn't complete that.",
              'error',
            )
          if (paid && !PAID_ENROLLMENT_ENABLED) {
            showToast('Paid courses are not available yet.', 'info')
            return
          }
          if (paid) {
            buyCourse.mutate(
              {
                courseId: course.id,
                input: {
                  payWith: 'MONEY',
                  provider: 'PAYSTACK',
                  method: 'CARD',
                },
              },
              {
                onSuccess: (result) => {
                  setEnrollModalVisible(false)
                  if (result.checkoutUrl) setCheckoutUrl(result.checkoutUrl)
                  else
                    showToast(
                      'Could not start the payment. Please try again.',
                      'error',
                    )
                },
                onError,
              },
            )
            return
          }
          enrollInCourse.mutate(course.id, {
            onSuccess: () => {
              setEnrollModalVisible(false)
              setEnrolledTab('content')
            },
            onError,
          })
        }}
      />

      <CheckoutWebView
        url={checkoutUrl}
        onClose={(completed) => {
          setCheckoutUrl(undefined)
          if (!completed) return
          // Enrolment appears once the server has the payment (webhook), so refetch.
          enrollmentsQuery.refetch()
          showToast(
            'Payment received. Your course will unlock shortly.',
            'success',
          )
        }}
      />

      <CourseCompleteSheet
        visible={completeSheetVisible}
        courseTitle={course.title}
        lessonsCount={totalLessons}
        totalTime={course.duration}
        onViewCertificate={() => {
          setCompleteSheetVisible(false)
          openCertificate()
        }}
        onClose={() => setCompleteSheetVisible(false)}
      />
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
    paddingBottom: 4,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 16,
  },
  category: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.light.primary[500],
  },
  title: {
    marginTop: -2,
  },
  hero: {
    width: '100%',
    aspectRatio: 16 / 11,
    borderRadius: 18,
  },
  card: {
    borderRadius: 20,
    padding: 18,
    gap: 12,
    ...shadows.sm,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '500',
  },
  description: {
    fontSize: 14,
    lineHeight: 21,
  },
  showMoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
  },
  showMoreText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.light.primary[500],
  },
  checkRow: {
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
  numberBubble: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.light.primary[100],
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  numberText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.light.primary[600],
  },
  checkText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  instructorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  instructorName: {
    fontSize: 15,
    fontWeight: '500',
  },
  certificateHeading: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 12,
  },
  progressCaption: {
    fontSize: 13,
    marginTop: -6,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  progressTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.light.border,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: colors.light.primary[500],
  },
  progressPercent: {
    fontSize: 13,
    fontWeight: '700',
  },
  tabRow: {
    marginTop: 4,
  },
  tabContent: {
    gap: 16,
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
  floatingButtonWrap: {
    position: 'absolute',
    left: 20,
    right: 20,
  },
  floatingButton: {
    backgroundColor: colors.light.primary[500],
    borderRadius: 999,
    paddingVertical: 16,
    alignItems: 'center',
    ...shadows.lg,
  },
  floatingButtonText: {
    color: colors.light.neutral.white,
    fontSize: 16,
    fontWeight: '700',
  },
})
