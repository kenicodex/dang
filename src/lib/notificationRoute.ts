import type { NotificationItem as ApiNotification } from '@/types/notifications'

/** First non-empty string among the given fields of the API notification. */
export function pick(n: object, keys: string[]): string | undefined {
  for (const key of keys) {
    const value = (n as Record<string, unknown>)[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return undefined
}

/**
 * Maps the API's deepLink (for example "/events/<id>?reminder=15m") to a route in this app.
 * The app's folders are route groups, so the API paths are rewritten to include them.
 * Returns null for paths the app has no screen for (for example admin pages).
 */
function routeFromDeepLink(link: string): string | null {
  const [path, query] = link.split('?')
  const suffix = query ? `?${query}` : ''
  const live = /^\/spaces\/([^/]+)\/live\/([^/]+)$/.exec(path)
  if (live) return `/(circles)/${live[1]}/live/${live[2]}${suffix}`
  const match = /^\/(events|users|messages|posts)\/([^/]+)$/.exec(path)
  if (!match) return null
  const [, kind, id] = match
  const route = {
    events: `/(events)/${id}`,
    users: `/(community)/profile/${id}`,
    messages: `/(chat)/thread/${id}`,
    posts: `/(community)/thread/${id}`,
  }[kind as 'events' | 'users' | 'messages' | 'posts']
  return `${route}${suffix}`
}

/**
 * The screen a notification refers to, or null if it can't be found from the data.
 * Checks the deepLink first, then the screen for its kind.
 */
export function routeForNotification(n: ApiNotification): string | null {
  const deepLink = pick(n, ['deepLink'])
  if (deepLink) {
    const route = routeFromDeepLink(deepLink)
    if (route) return route
  }

  const postId = pick(n, ['postId', 'targetPostId'])
  const eventId = pick(n, ['eventId', 'targetEventId'])
  const spaceId = pick(n, ['spaceId', 'circleId'])
  const actorId =
    pick(n, ['actorId', 'fromUserId', 'senderId']) ??
    pick(n.actor ?? {}, ['id'])
  const courseId = pick(n, ['courseId'])
  const dropId = pick(n, ['dropId'])
  const entityId = pick(n, ['entityId', 'targetId'])

  switch (n.variant ?? n.type) {
    case 'LIKE':
    case 'REPLY':
    case 'REPOST':
    case 'MENTION':
    case 'like':
    case 'reply':
    case 'repost':
    case 'mention': {
      const id = postId ?? entityId
      return id ? `/(community)/thread/${id}` : null
    }
    case 'FOLLOW':
    case 'follow':
      return actorId ? `/(community)/profile/${actorId}` : null
    case 'EVENT':
    case 'EVENT_REMINDER':
    case 'session':
      return eventId ? `/(events)/${eventId}` : null
    case 'anon-live':
      return spaceId && eventId ? `/(circles)/${spaceId}/live/${eventId}` : null
    case 'anon-rejected':
      return spaceId ? `/(circles)/${spaceId}` : null
    case 'LEARNING':
    case 'course-complete':
      return courseId ? `/(learning)/course/${courseId}` : null
    case 'drop':
      return dropId ? `/(lifestyle)/drop/${dropId}` : null
    case 'PAYMENT':
    case 'subscription':
      return '/(account)/subscription'
    case 'streak':
      return '/(account)/challenges'
    default:
      return null
  }
}
