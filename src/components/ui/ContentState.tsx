import React from 'react'
import { View, StyleSheet } from 'react-native'
import { Skeleton, SkeletonCard } from './Skeleton'
import { EmptyState } from './EmptyState'
import { Text } from './Text'
import { Button } from './Button'

export type ContentStateKind = 'loading' | 'error' | 'empty' | 'ready'

export interface ContentStateInput {
  /** True until the first response (React Query: `isPending`). Checked before anything else. */
  isLoading: boolean
  isError?: boolean
  /** True only after a response with no items. Never shown while loading. */
  isEmpty?: boolean
}

/**
 * Decides which view a screen shows. Loading always wins, so an empty state
 * is never shown before the first response has arrived.
 */
export function resolveContentState({
  isLoading,
  isError = false,
  isEmpty = false,
}: ContentStateInput): ContentStateKind {
  if (isLoading) return 'loading'
  if (isError) return 'error'
  if (isEmpty) return 'empty'
  return 'ready'
}

export type LoadingVariant = 'list' | 'card' | 'detail' | 'spinner'

interface LoadingStateProps {
  variant?: LoadingVariant
  /** Number of placeholder rows or cards for the `list` and `card` variants. */
  count?: number
}

/** Skeleton placeholders shaped like the content they stand in for. */
export function LoadingState({
  variant = 'list',
  count = 3,
}: LoadingStateProps) {
  return (
    <View
      style={styles.loading}
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
      accessibilityState={{ busy: true }}
    >
      {variant === 'spinner' ? (
        <View style={styles.spinnerWrap}>
          <Skeleton width={120} height={12} />
        </View>
      ) : variant === 'card' ? (
        Array.from({ length: count }, (_, i) => <SkeletonCard key={i} />)
      ) : variant === 'detail' ? (
        <View style={styles.detail}>
          <Skeleton width={96} height={96} borderRadius={48} />
          <Skeleton width="60%" height={18} />
          <Skeleton width="40%" height={14} />
          <View style={styles.detailBody}>
            <Skeleton width="100%" height={14} />
            <Skeleton width="90%" height={14} />
            <Skeleton width="75%" height={14} />
          </View>
        </View>
      ) : (
        Array.from({ length: count }, (_, i) => (
          <View key={i} style={styles.listRow}>
            <Skeleton width={44} height={44} borderRadius={22} />
            <View style={styles.listText}>
              <Skeleton width="60%" height={14} />
              <Skeleton width="40%" height={12} />
            </View>
          </View>
        ))
      )}
    </View>
  )
}

interface ContentStateProps extends ContentStateInput {
  loadingVariant?: LoadingVariant
  loadingCount?: number
  emptyTitle: string
  emptyDescription?: string
  emptyIcon?: React.ReactNode
  errorMessage?: string
  onRetry?: () => void
  children: React.ReactNode
}

/**
 * Wraps a list or screen body: loading first, then error, then empty, then content.
 * Pass `isLoading: query.isPending` from React Query.
 */
export function ContentState({
  isLoading,
  isError,
  isEmpty,
  loadingVariant = 'list',
  loadingCount,
  emptyTitle,
  emptyDescription,
  emptyIcon,
  errorMessage = 'Something went wrong. Please try again.',
  onRetry,
  children,
}: ContentStateProps) {
  const state = resolveContentState({ isLoading, isError, isEmpty })

  if (state === 'loading') {
    return <LoadingState variant={loadingVariant} count={loadingCount} />
  }
  if (state === 'error') {
    return (
      <View style={styles.error}>
        <Text variant="h3" style={styles.centered}>
          Couldn&apos;t load this
        </Text>
        <Text variant="caption" style={styles.centered}>
          {errorMessage}
        </Text>
        {onRetry && (
          <View style={styles.retry}>
            <Button title="Try again" onPress={onRetry} />
          </View>
        )}
      </View>
    )
  }
  if (state === 'empty') {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        icon={emptyIcon}
      />
    )
  }
  return <>{children}</>
}

const styles = StyleSheet.create({
  loading: {
    padding: 16,
    gap: 12,
  },
  spinnerWrap: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  listText: {
    flex: 1,
    gap: 6,
  },
  detail: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 24,
  },
  detailBody: {
    width: '100%',
    gap: 8,
    marginTop: 16,
  },
  error: {
    padding: 32,
    alignItems: 'center',
    gap: 8,
  },
  centered: {
    textAlign: 'center',
  },
  retry: {
    marginTop: 16,
    minWidth: 200,
  },
})
