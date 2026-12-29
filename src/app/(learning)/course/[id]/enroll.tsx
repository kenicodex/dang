import { useMemo, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { useLocalSearchParams, useRouter } from 'expo-router'

import { ApiError } from '@/api/client'
import {
  useBuyCourse,
  useCourse,
  useCourses,
  useEnrollInCourse,
  useEnrollments,
} from '@/api/hooks'
import { toCourseDetail, type CourseDetailApi } from '@/components/learning'
import { CheckoutWebView } from '@/components/payments/CheckoutWebView'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import {
  PageError,
  PageLoading,
  PageNotFound,
} from '@/components/ui/PageStates'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'
import { useUIStore } from '@/store/useUIStore'
import { colors } from '@/theme/colors'
import { shadows } from '@/theme/shadows'

// Paid courses are bought through Paystack checkout.
const PAID_ENROLLMENT_ENABLED = true

export default function EnrollScreen() {
  const theme = useTheme()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { id } = useLocalSearchParams<{ id: string }>()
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
  const enrollInCourse = useEnrollInCourse()
  const buyCourse = useBuyCourse()
  const [checkoutUrl, setCheckoutUrl] = useState<string | undefined>()
  const submitting = enrollInCourse.isPending || buyCourse.isPending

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

  const onError = (e: unknown) =>
    showToast(
      e instanceof ApiError ? e.message : "Couldn't complete that.",
      'error',
    )

  const enrollNow = () => {
    const paid = course.isFree === false || (course.priceMinorUnits ?? 0) > 0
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
        showToast('You are enrolled.', 'success')
        router.back()
      },
      onError,
    })
  }

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: theme.bgAlt },
        { backgroundColor: theme.bgAlt },
      ]}
      edges={['top']}
    >
      <Pressable
        style={[styles.close, { backgroundColor: theme.surface }]}
        onPress={() => router.back()}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="Close"
      >
        <Icon name="xmark" size={16} tintColor={theme.text} />
      </Pressable>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.eyebrow, { color: theme.textSoft }]}>
          Enroll in this course
        </Text>
        <Text variant="h2" style={styles.courseTitle}>
          {course.title}
        </Text>

        <View
          style={[styles.card, { backgroundColor: colors.light.neutral.white }]}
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

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <Button
          title="Enroll Now"
          onPress={enrollNow}
          loading={submitting}
          disabled={submitting}
          style={styles.enrollButton}
        />
      </View>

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
          router.back()
        }}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  close: {
    marginLeft: 20,
    marginTop: 8,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
    gap: 16,
  },
  eyebrow: {
    fontSize: 17,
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
  },
  enrollButton: {
    borderRadius: 999,
    backgroundColor: colors.light.primary[500],
  },
})
