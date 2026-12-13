import { useTheme } from '@/hooks/use-theme'
import {
  PageError,
  PageLoading,
  PageNotFound,
} from '@/components/ui/PageStates'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Icon } from '@/components/ui/Icon'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Text } from '@/components/ui/Text'
import { Button } from '@/components/ui/Button'
import { toCourseDetail, CertificatePreview } from '@/components/learning'
import { useCourses } from '@/api/hooks'
import { useAuthStore, useUIStore } from '@/store'
import { colors } from '@/theme/colors'
import { usePullToRefresh } from '@/hooks/usePullToRefresh'

export default function CourseCertificateScreen() {
  const theme = useTheme()
  const { refreshControl } = usePullToRefresh()
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const user = useAuthStore((s) => s.user)
  const showToast = useUIStore((s) => s.showToast)

  const coursesQuery = useCourses()
  const listCourse = coursesQuery.data?.items.find((c) => c.id === id)
  const course = listCourse ? toCourseDetail(listCourse) : undefined

  if (coursesQuery.isPending) return <PageLoading />
  if (coursesQuery.isError) {
    return <PageError onRetry={() => coursesQuery.refetch()} />
  }
  if (!course) {
    return (
      <PageNotFound
        title="Certificate not found"
        description="This certificate may not exist or belong to another account."
      />
    )
  }

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: theme.bgAlt },
        { backgroundColor: theme.bgAlt },
      ]}
      edges={['top', 'bottom']}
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
          <Icon name="xmark" size={16} tintColor={theme.text} />
        </Pressable>
        <Text variant="h3" style={styles.headerTitle}>
          Course Certificate
        </Text>
        <View
          style={[
            styles.iconButton,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
        />
      </View>

      <ScrollView
        refreshControl={refreshControl}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <CertificatePreview
          courseTitle={course.title}
          recipientName={user?.displayName ?? ''}
          completedOn={new Date().toLocaleDateString('en-US', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })}
        />

        <Text style={[styles.congrats, { color: theme.text }]}>
          Congratulations on successfully completing the &ldquo;
          <Text style={styles.congratsBold}>{course.title}</Text>&rdquo; course
          and earning your certificate!
        </Text>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title="Download Certificate"
          onPress={() => showToast('Downloading your certificate…', 'success')}
          icon={
            <Icon
              name="arrow.down.circle"
              size={18}
              tintColor={colors.light.neutral.white}
            />
          }
          style={styles.downloadButton}
        />
        <Button
          title="Share Certificate"
          variant="ghost"
          onPress={() => showToast('Share sheet coming soon.', 'info')}
          icon={
            <Icon
              name="square.and.arrow.up"
              size={16}
              tintColor={colors.light.primary[600]}
            />
          }
          style={styles.shareButton}
          textStyle={styles.shareButtonText}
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
    paddingBottom: 24,
    gap: 20,
  },
  congrats: {
    fontSize: 15,
    lineHeight: 22,
  },
  congratsBold: {
    fontWeight: '700',
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 8,
    gap: 10,
  },
  downloadButton: {
    borderRadius: 999,
    backgroundColor: colors.light.primary[500],
  },
  shareButton: {
    borderRadius: 999,
    backgroundColor: colors.light.primary[50],
  },
  shareButtonText: {
    color: colors.light.primary[600],
  },
})
