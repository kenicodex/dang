// Member notifications (/notifications/*). The spec publishes no response
// schemas for these, so the response types are guesses. Verify them.

export type NotificationType =
  | 'SYSTEM'
  | 'EVENT_REMINDER'
  | 'PAYMENT'
  | 'MODERATION'
  | 'ANNOUNCEMENT'
  | 'EVENT'
  | 'LEARNING'
  | 'PERK'
  | 'DIRECTORY'
  | 'SUPPORT'
  | 'REWARD'
  | 'LIKE'
  | 'FOLLOW'
  | 'MENTION'
  | 'REPLY'
  | 'REPOST'

export interface NotificationItem {
  id: string
  type?: NotificationType
  title?: string
  body?: string
  read?: boolean
  /** What the API actually sends for read state. */
  isRead?: boolean
  readAt?: string | null
  createdAt?: string
  /** Display fields some responses send already prepared. */
  variant?: string
  day?: string
  timeAgo?: string
  unread?: boolean
  actorName?: string
  /** Where tapping the notification leads, e.g. "/events/<id>?reminder=15m". */
  deepLink?: string
  actor?: {
    id?: string
    displayName?: string
    handle?: string
    avatarUrl?: string
  }
  [key: string]: unknown
}

export interface NotificationQuery {
  cursor?: string
  limit?: number
  unread?: boolean
  type?: NotificationType
}

export interface UnreadCount {
  count: number
}

/** Push switches per category. The PUT body is the same shape, partial. */
export interface NotificationPreferences {
  follows: boolean
  replies: boolean
  mentions: boolean
  reposts: boolean
  events: boolean
  announcements: boolean
}

export type UpdateNotificationPreferencesInput =
  Partial<NotificationPreferences>

export interface DirectMessage {
  id: string
  subject?: string
  body?: string
  attachmentUrl?: string
  [key: string]: unknown
}

export interface MessageAttachmentLink {
  url: string
}
