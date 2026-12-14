import {
  PageError,
  PageLoading,
  PageNotFound,
} from '@/components/ui/PageStates'
import { useEffect, useRef, useState } from 'react'
import { useUIStore } from '@/store/useUIStore'
import { ApiError } from '@/api/client'
import { useLocalSearchParams, useRouter } from 'expo-router'

import {
  LiveRoomView,
  WaitingRoomView,
  ReplayPlayerView,
} from '@/components/learning'
import { lessonToSessionEntry } from '@/components/learning/liveSession.data'
import {
  useJoinLive,
  useLesson,
  useLiveStatus,
  useReplay,
} from '@/api/hooks/learning.hooks'

export default function LiveSessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const [sessionStarted, setSessionStarted] = useState(false)

  const lessonQuery = useLesson(id)
  const liveQuery = useLiveStatus(id)
  const joinLive = useJoinLive()
  const showToast = useUIStore((s) => s.showToast)
  const joinedRef = useRef(false)
  const liveState = liveQuery.data?.state
  // The replay exists once the session has ended.
  const replayQuery = useReplay(id, liveState === 'ENDED')

  // Joining is recorded once, when the session goes live for this member.
  useEffect(() => {
    if (liveState !== 'LIVE' || joinedRef.current) return
    joinedRef.current = true
    joinLive.mutate(id, {
      onError: (e) =>
        showToast(
          e instanceof ApiError ? e.message : "Couldn't join the session.",
          'error',
        ),
    })
  }, [liveState, id, joinLive, showToast])

  const joinAndStart = () =>
    joinLive.mutate(id, {
      onSuccess: () => setSessionStarted(true),
      onError: (e) =>
        showToast(
          e instanceof ApiError ? e.message : "Couldn't join the session.",
          'error',
        ),
    })

  if (lessonQuery.isPending || liveQuery.isPending) return <PageLoading />
  if (lessonQuery.isError || liveQuery.isError) {
    return (
      <PageError
        onRetry={() => {
          void lessonQuery.refetch()
          void liveQuery.refetch()
        }}
      />
    )
  }
  if (!lessonQuery.data) {
    return (
      <PageNotFound
        title="Session not found"
        description="This session may have ended or been removed."
        browseHref="/(learning)/sessions"
        browseLabel="Browse sessions"
      />
    )
  }

  const session = lessonToSessionEntry(lessonQuery.data, liveQuery.data?.state)
  const goBack = () => router.back()

  if (session.status === 'live' || sessionStarted) {
    return <LiveRoomView session={session} onLeave={goBack} />
  }

  if (session.status === 'upcoming') {
    return (
      <WaitingRoomView
        session={session}
        onLeave={goBack}
        onReady={joinAndStart}
      />
    )
  }

  return (
    <ReplayPlayerView
      session={{
        ...session,
        duration: replayQuery.data?.duration ?? session.duration,
      }}
      onClose={goBack}
    />
  )
}
