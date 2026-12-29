export type ChatThreadKind = 'personal' | 'group'
export type CallKind = 'audio' | 'video'
export type ChatMessageKind =
  'text' | 'call' | 'voice' | 'link' | 'file' | 'divider'
export type ChatMessageStatus = 'sent' | 'delivered' | 'read'

export interface MessageReaction {
  emoji: string
  count: number
}

export interface ChatThreadSummary {
  id: string
  kind: ChatThreadKind
  memberId?: string
  title: string
  handle?: string
  avatarUrl?: string
  memberAvatars?: string[]
  memberCount?: number
  activeCount?: number
  isOnline?: boolean
  preview: string
  time: string
  unreadCount?: number
  circle?: {
    isPrivate: boolean
    hostedBy: string
    description: string
    bio?: string
  }
}

export interface ChatMessage {
  id: string
  threadId: string
  fromMe: boolean
  senderId?: string
  senderName?: string
  senderRole?: string
  senderAvatarUrl?: string
  kind: ChatMessageKind
  content?: string
  time?: string
  status?: ChatMessageStatus
  dateLabel?: string
  quoted?: string
  isPinned?: boolean
  /** The sender deleted this message; the bubble stays as a placeholder. */
  deleted?: boolean
  reactions?: MessageReaction[]
  call?: {
    kind: CallKind
    missed?: boolean
    ongoing?: boolean
    duration: string
  }
  voice?: { duration: string }
  link?: { title: string; url: string; imageUrl?: string }
  file?: { name: string; url: string; isAudio: boolean }
  /** True while a photo or file is still uploading. */
  pending?: boolean
  /** Photo sent in the message, if any. */
  image?: { url: string }
}

export interface CallLogEntry {
  id: string
  memberId: string
  kind: CallKind
  missed?: boolean
  direction: 'incoming' | 'outgoing'
  duration: string
  timeAgo: string
}

export type CircleSessionStatus = 'upcoming' | 'starting_soon' | 'live'

export interface CircleSessionHost {
  name: string
  avatarUrl?: string
  title?: string
}

export interface CircleSession {
  id: string
  threadId: string
  title: string
  status: CircleSessionStatus
  privateTag?: string
  date: string
  time: string
  startsInLabel?: string
  host: CircleSessionHost
  attendeeCount: number
  attendeeAvatars?: string[]
  liveAvatars?: string[]
  liveLabel?: string
  description?: string
  reminderLabel?: string
  isGoing?: boolean
  pastRecordings?: {
    id: string
    title: string
    date: string
    hostName: string
    hostAvatarUrl?: string
    attendeeCount: number
  }[]
  upcomingEvent?: {
    id: string
    title: string
    date: string
    hostAvatarUrl?: string
    isGoing?: boolean
  }
}

export type MediaItemKind = 'image' | 'video' | 'doc' | 'link'

export interface MediaItem {
  id: string
  threadId: string
  kind: MediaItemKind
  title?: string
  subtitle?: string
  url?: string
  imageUrl?: string
  sizeLabel?: string
  fromMe: boolean
  senderName: string
  dateGroup: string
}

export interface GroupMemberEntry {
  memberId: string
  name: string
  role?: string
  avatarUrl?: string
  isYou?: boolean
}

// ---------------------------------------------------------------------------
// API types for /chat. Request bodies follow the spec (CreateGroupChatDto,
// UpdateGroupChatDto, SetInviteLinkDto, AddGroupMembersDto). Response shapes
// are not published in the spec, so the response types below are assumptions
// and should be checked against a real response.
// ---------------------------------------------------------------------------

/** POST /chat/token. Assumed shape; apiKey falls back to EXPO_PUBLIC_STREAM_API_KEY. */
export interface ChatConnectToken {
  token: string
  apiKey?: string
  userId?: string
}

/** A chat channel the API hands back (DM start, group create, invite join). */
export interface ChatChannelRef {
  channelId: string
  channelType?: string
  cid?: string
}

export interface CreateGroupChatInput {
  name: string
  description?: string
  photoUploadId?: string
  memberIds: string[]
}

export interface UpdateGroupChatInput {
  name?: string
  description?: string
  photoUploadId?: string
  removePhoto?: boolean
}

export interface InviteLink {
  url?: string
  token?: string
  enabled: boolean
}

export interface AddGroupMembersInput {
  memberIds: string[]
}

export interface StarredChat {
  channelId: string
  title?: string
  kind?: ChatThreadKind
  avatarUrl?: string
  starredAt?: string
}

/** One entry in GET /chat/calls. */
export interface ChatCallRecord {
  id: string
  channelId: string
  channelTitle?: string
  kind?: CallKind
  startedById?: string
  startedByName?: string
  startedAt: string
  endedAt?: string
  durationSeconds?: number
  participantIds?: string[]
  missed?: boolean
}

export interface ChatCallsParams {
  cursor?: string
  limit?: number
  channelId?: string
}

/** Response of POST /chat/{channelId}/call and /call/join. Assumed shape. */
export interface ChatCallSession {
  callId?: string
  /** Daily room URL, opened with the Daily SDK. */
  roomUrl?: string
  roomName?: string
  /** Daily meeting token. The caller's token makes them the room host. */
  token?: string
  startedAt?: string
}
