import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { RefreshControl } from 'react-native'

import { colors } from '@/theme/colors'

/**
 * Pull-to-refresh for screens that fetch data. Refetches the queries that are
 * mounted right now (this screen's, and any kept-alive tab) and returns a
 * `refreshControl` element to pass to the screen's ScrollView or FlashList.
 * `refetchQueries` does not throw on failure, so the spinner always stops and
 * cached data stays on screen.
 */
export function usePullToRefresh() {
  const queryClient = useQueryClient()
  const [refreshing, setRefreshing] = useState(false)

  const onRefresh = async () => {
    setRefreshing(true)
    try {
      await queryClient.refetchQueries({ type: 'active' })
    } finally {
      setRefreshing(false)
    }
  }

  const refreshControl = (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      tintColor={colors.light.primary[500]}
    />
  )

  return { refreshing, refreshControl }
}
