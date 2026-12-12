import React from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter, type Href } from 'expo-router'
import { LoadingState } from './ContentState'
import { NotFoundState } from './NotFoundState'
import { StyleSheet } from 'react-native'

/** Full-page loading state. Use it while the page's data query is pending. */
export function PageLoading() {
  return (
    <SafeAreaView style={styles.page} edges={['top', 'bottom']}>
      <LoadingState variant="detail" />
    </SafeAreaView>
  )
}

interface PageErrorProps {
  title?: string
  description?: string
  onRetry: () => void
}

/** Full-page error state for a failed request, with a retry action. */
export function PageError({
  title = "Couldn't load this",
  description = 'Check your connection and try again.',
  onRetry,
}: PageErrorProps) {
  const router = useRouter()
  return (
    <SafeAreaView style={styles.page} edges={['top', 'bottom']}>
      <NotFoundState
        icon="exclamationmark.circle"
        title={title}
        description={description}
        primaryAction={{ label: 'Try again', onPress: onRetry }}
        secondaryAction={{ label: 'Go back', onPress: () => router.back() }}
      />
    </SafeAreaView>
  )
}

interface PageNotFoundProps {
  title: string
  description?: string
  /** Where "Browse" sends the user, e.g. the list this item belongs to. */
  browseHref?: Href
  browseLabel?: string
}

/** Full-page not-found state. Only show it after the page's query has finished loading. */
export function PageNotFound({
  title,
  description,
  browseHref,
  browseLabel = 'Browse all',
}: PageNotFoundProps) {
  const router = useRouter()
  return (
    <SafeAreaView style={styles.page} edges={['top', 'bottom']}>
      <NotFoundState
        title={title}
        description={description}
        primaryAction={
          browseHref
            ? { label: browseLabel, onPress: () => router.replace(browseHref) }
            : undefined
        }
        secondaryAction={{ label: 'Go back', onPress: () => router.back() }}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
  },
})
