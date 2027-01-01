import type { NotificationItem } from '@/types/notifications'
import { routeForNotification } from '@/lib/notificationRoute'

/**
 * The data keys the server sends with a push. Send these as FCM *data* fields (strings).
 *
 * Calls (chat):
 *   type        'call.incoming' | 'call.missed' | 'call.cancelled'
 *   channelId   chat channel the call belongs to
 *   callId      the call session id
 *   callKind    'audio' | 'video'
 *   callerName  shown on the incoming call screen
 *
 * Live rooms (spaces, events, learning):
 *   type        'live.incoming' (rings) | 'live.reminder' | 'live.ended' (notification only)
 *   liveKind    'space' | 'event' | 'learning'
 *   liveId      space live room id, event id, or lesson id (learning), depending on liveKind
 *   spaceId     required for liveKind 'space'
 *   title       the room, event or session name
 *   hostName    shown on the ring screen
 *
 * Any type:
 *   deepLink    API path such as "/events/<id>"; mapped to an app screen by the app
 *   route       optional app route (starts with "/"), used when deepLink does not map
 *   title, body optional text for a visible notification
 */
export type PushData = Record<string, string>

export type LiveKind = 'space' | 'event' | 'learning'

export interface IncomingCallPush {
  callId: string
  channelId: string
  kind: 'audio' | 'video'
  callerName: string
}

export interface IncomingLivePush {
  liveKind: LiveKind
  liveId: string
  spaceId?: string
  title: string
  hostName: string
}

export function isIncomingCall(data: PushData): boolean {
  return data.type === 'call.incoming'
}

export function parseIncomingCall(data: PushData): IncomingCallPush | null {
  if (!isIncomingCall(data) || !data.channelId) return null
  return {
    callId: data.callId ?? '',
    channelId: data.channelId,
    kind: data.callKind === 'video' ? 'video' : 'audio',
    callerName: data.callerName?.trim() || 'Sister',
  }
}

export function isLive(data: PushData): boolean {
  return data.type?.startsWith('live.') ?? false
}

export function parseLive(data: PushData): IncomingLivePush | null {
  const liveKind = data.liveKind
  if (liveKind !== 'space' && liveKind !== 'event' && liveKind !== 'learning') {
    return null
  }
  if (!data.liveId) return null
  if (liveKind === 'space' && !data.spaceId) return null
  return {
    liveKind,
    liveId: data.liveId,
    spaceId: data.spaceId,
    title: data.title?.trim() || 'Live now',
    hostName: data.hostName?.trim() || 'Your community',
  }
}

/** The screen a live room, event livestream or learning session opens in the app. */
export function liveRoute(live: IncomingLivePush): string {
  if (live.liveKind === 'space') {
    return `/(circles)/${encodeURIComponent(live.spaceId ?? '')}/live/${encodeURIComponent(live.liveId)}`
  }
  if (live.liveKind === 'event') {
    return `/(events)/${encodeURIComponent(live.liveId)}/room`
  }
  return `/(learning)/session/${encodeURIComponent(live.liveId)}`
}

/** The in-app screen a tapped push should open, or null to stay where the user is. */
export function routeForPush(data: PushData): string | null {
  if (data.type === 'live.incoming') {
    const live = parseLive(data)
    if (!live) return null
    return `/incoming-live?liveKind=${live.liveKind}&liveId=${encodeURIComponent(live.liveId)}${live.spaceId ? `&spaceId=${encodeURIComponent(live.spaceId)}` : ''}&title=${encodeURIComponent(live.title)}&hostName=${encodeURIComponent(live.hostName)}`
  }
  if (data.type === 'live.reminder' || data.type === 'live.ended') {
    const live = parseLive(data)
    return live ? liveRoute(live) : null
  }
  const incoming = parseIncomingCall(data)
  if (incoming) {
    return `/incoming-call?channelId=${encodeURIComponent(incoming.channelId)}&callId=${encodeURIComponent(incoming.callId)}&kind=${incoming.kind}&callerName=${encodeURIComponent(incoming.callerName)}`
  }
  if (data.type === 'call.missed' && data.channelId) {
    return `/(chat)/thread/${encodeURIComponent(data.channelId)}`
  }
  // Bell notifications carry a deepLink; the app maps it to its own screens.
  if (data.deepLink) {
    const fromDeepLink = routeForNotification({
      ...data,
    } as unknown as NotificationItem)
    if (fromDeepLink) return fromDeepLink
  }
  return data.route?.startsWith('/') ? data.route : null
}
