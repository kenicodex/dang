import {
  PageError,
  PageLoading,
  PageNotFound,
} from '@/components/ui/PageStates'
import { useState } from 'react'
import { useLocalSearchParams, useRouter } from 'expo-router'

import {
  LiveRoomView,
  WaitingRoomView,
  ReplayPlayerView,
  toSessionEntry,
} from '@/components/learning'
import { useLiveSessions } from '@/api/hooks'

export default function LiveSessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const [sessionStarted, setSessionStarted] = useState(false)

  const sessionsQuery = useLiveSessions()
  const listSession = sessionsQuery.data?.find((s) => s.id === id)
  const session = listSession ? toSessionEntry(listSession) : undefined

  if (sessionsQuery.isPending) return <PageLoading />
  if (sessionsQuery.isError) {
    return <PageError onRetry={() => sessionsQuery.refetch()} />
  }
  if (!session) {
    return (
      <PageNotFound
        title="Session not found"
        description="This session may have ended or been removed."
        browseHref="/(learning)/sessions"
        browseLabel="Browse sessions"
      />
    )
  }

  const goBack = () => router.back()

  if (session.status === 'live' || sessionStarted) {
    return <LiveRoomView session={session} onLeave={goBack} />
  }

  if (session.status === 'upcoming') {
    return (
      <WaitingRoomView
        session={session}
        onLeave={goBack}
        onReady={() => setSessionStarted(true)}
      />
    )
  }

  return <ReplayPlayerView session={session} onClose={goBack} />
}
