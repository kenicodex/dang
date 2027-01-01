import { useEffect } from 'react'
import type { Href } from 'expo-router'
import { useRouter } from 'expo-router'

import { reportError } from '@/lib/errorReporting'
import { useAuthStore } from '@/store/useAuthStore'
import { startVoipPush } from '@/lib/calls/voipPush'
import { registerForPush, startPushListeners } from './pushService'

/** While signed in: registers this device for push and routes pushes to the right screen. */
export function usePushNotifications() {
  const router = useRouter()
  const accessToken = useAuthStore((s) => s.accessToken)

  useEffect(() => {
    if (!accessToken) return
    registerForPush().catch((e) =>
      reportError(e, { source: 'registerForPush' }),
    )
    const stopListeners = startPushListeners((route: Href) =>
      router.push(route),
    )
    const stopVoip = startVoipPush((route) => router.push(route))
    return () => {
      stopListeners()
      stopVoip()
    }
  }, [accessToken, router])
}
