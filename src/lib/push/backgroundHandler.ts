/**
 * Background push handling. Imported at the top of the root layout, so it is registered
 * before the app runs in the background (FCM can start the JS runtime for a data message).
 */
import type { FirebaseMessagingTypes } from '@react-native-firebase/messaging'

type RemoteMessage = FirebaseMessagingTypes.RemoteMessage

import { displayPush, setPendingRoute } from './pushService'
import { routeForPush, type PushData } from './payload'
import { loadMessaging, loadNotifee, messagingInstance } from './firebase'

const fm = loadMessaging()
const app = fm && messagingInstance(fm)
if (fm && app) {
  fm.setBackgroundMessageHandler(app, async (message: RemoteMessage) => {
    const data = (message.data ?? {}) as PushData
    await displayPush(
      data,
      message.notification?.title,
      message.notification?.body,
    )
  })
}

const notifee = loadNotifee()
if (notifee) {
  notifee.default.onBackgroundEvent(async ({ type, detail }) => {
    if (type === notifee.EventType.PRESS) {
      setPendingRoute(
        routeForPush((detail.notification?.data ?? {}) as PushData),
      )
    }
  })
}
