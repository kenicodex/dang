import type { Href } from 'expo-router'
import type { FirebaseMessagingTypes } from '@react-native-firebase/messaging'

type RemoteMessage = FirebaseMessagingTypes.RemoteMessage

import { pushApi } from '@/api/services/push.service'
import { reportError } from '@/lib/errorReporting'
import { channelFor, ensureChannels } from './channels'
import {
  loadMessaging,
  loadNotifee,
  messagingInstance,
  pushPlatform,
} from './firebase'
import { routeForPush, type PushData } from './payload'

let currentToken: string | null = null
let voipTokenForRegistration: string | undefined
/** A route from a notification tapped while the app was closed or in the background. */
let pendingRoute: string | null = null

export function takePendingRoute(): string | null {
  const route = pendingRoute
  pendingRoute = null
  return route
}

export function setPendingRoute(route: string | null) {
  pendingRoute = route
}

/** Asks for permission, gets this device's FCM token and sends it to the server. */
export async function registerForPush(): Promise<void> {
  const fm = loadMessaging()
  const app = fm && messagingInstance(fm)
  if (!fm || !app) return
  // Firebase's requestPermission does not prompt on Android, so Notifee asks for the
  // Android 13+ notification permission (POST_NOTIFICATIONS) first.
  const notifee = loadNotifee()
  if (notifee) {
    await notifee.default.requestPermission().catch(() => undefined)
  }
  const status = await fm.requestPermission(app)
  const allowed =
    status === fm.AuthorizationStatus.AUTHORIZED ||
    status === fm.AuthorizationStatus.PROVISIONAL
  if (!allowed) {
    if (__DEV__) console.log('[push] permission not granted, status', status)
    return
  }
  await ensureChannels()
  const token = await fm.getToken(app)
  await saveToken(token)
}

/** Sets the iOS PushKit token to send with the next registration. */
export function setVoipToken(token: string | undefined) {
  voipTokenForRegistration = token
}

/** The FCM token this device last registered, or null before registration. */
export function getCurrentPushToken(): string | null {
  return currentToken
}

async function saveToken(token: string) {
  // Debug: shows the FCM token so it can be matched to the server registration.
  if (__DEV__) console.log('[push] FCM token', token)
  currentToken = token
  await pushApi.registerToken(token, pushPlatform(), voipTokenForRegistration)
}

/** Shows a push as a local notification, using the channel that matches its type. */
export async function displayPush(
  data: PushData,
  title?: string,
  body?: string,
) {
  const notifee = loadNotifee()
  if (!notifee) return
  await ensureChannels()
  await notifee.default.displayNotification({
    title: title ?? data.title ?? 'Dang',
    body: body ?? data.body,
    data,
    android: {
      channelId: channelFor(data.type, data.callKind),
      pressAction: { id: 'default' },
    },
    ios: { sound: 'default' },
  })
}

/**
 * Listens for pushes while the app is open. Incoming calls open the call screen directly;
 * other pushes show a notification. Returns a function that stops listening.
 */
export function startPushListeners(onRoute: (route: Href) => void): () => void {
  const fm = loadMessaging()
  const app = fm && messagingInstance(fm)
  const notifee = loadNotifee()
  const unsubs: Array<() => void> = []

  const go = (data: PushData | undefined) => {
    const route = data ? routeForPush(data) : null
    if (route) onRoute(route as Href)
  }

  if (fm && app) {
    unsubs.push(
      fm.onTokenRefresh(app, (token: string) => {
        saveToken(token).catch((e) => reportError(e, { source: 'pushToken' }))
      }),
    )
    unsubs.push(
      fm.onMessage(app, async (message: RemoteMessage) => {
        const data = (message.data ?? {}) as PushData
        if (data.type === 'call.incoming' || data.type === 'live.incoming') {
          go(data)
          return
        }
        await displayPush(
          data,
          message.notification?.title,
          message.notification?.body,
        )
      }),
    )
    unsubs.push(
      fm.onNotificationOpenedApp(app, (message: RemoteMessage) =>
        go(message.data as PushData),
      ),
    )
    fm.getInitialNotification(app)
      .then((message) => {
        if (message) go(message.data as PushData)
      })
      .catch(() => undefined)
  }

  if (notifee) {
    unsubs.push(
      notifee.default.onForegroundEvent(({ type, detail }) => {
        if (type === notifee.EventType.PRESS)
          go(detail.notification?.data as PushData)
      }),
    )
  }

  const pending = takePendingRoute()
  if (pending) onRoute(pending as Href)

  return () => unsubs.forEach((off) => off())
}

/** Removes this device's token on sign-out, so the signed-out user stops getting pushes. */
export async function unregisterPush(): Promise<void> {
  const token = currentToken
  currentToken = null
  if (token) {
    await pushApi.unregisterToken(token).catch(() => undefined)
  }
  const fm = loadMessaging()
  const app = fm && messagingInstance(fm)
  if (fm && app) {
    await fm.deleteToken(app).catch(() => undefined)
  }
}
