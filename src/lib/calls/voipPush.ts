import { Platform } from 'react-native'
import type { Href } from 'expo-router'

import { pushApi } from '@/api/services/push.service'
import { reportError } from '@/lib/errorReporting'
import { getCurrentPushToken, setVoipToken } from '@/lib/push/pushService'
import { subscribeVoipPush, type CallDetails } from '../../../modules/voip-push'

/**
 * iOS only. Connects the PushKit VoIP token and CallKit answers to the app.
 * Returns an unsubscribe function. Does nothing on Android.
 */
export function startVoipPush(route: (href: Href) => void): () => void {
  if (Platform.OS !== 'ios') return () => {}

  return subscribeVoipPush({
    onToken: (voipToken) => {
      setVoipToken(voipToken)
      const fcm = getCurrentPushToken()
      // The FCM token is usually registered first. If it isn't, saveToken sends the VoIP token later.
      if (!fcm) return
      pushApi
        .registerToken(fcm, 'IOS', voipToken)
        .catch((e) => reportError(e, { source: 'voipToken' }))
    },
    onAnswer: (call: CallDetails) => {
      route(
        `/(chat)/call/${encodeURIComponent(call.callId)}?kind=${call.callKind ?? 'audio'}&mode=join` as Href,
      )
    },
  })
}
