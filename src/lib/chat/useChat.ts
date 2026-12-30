import { useEffect, useMemo, useRef, useState } from 'react'
import { AppState } from 'react-native'
import { nsToDate } from 'stream-chat'
import type { Channel, LocalMessage, StreamChat } from 'stream-chat'

import { connectChat } from '@/lib/chat/chatClient'
import { useAuthStore } from '@/store/useAuthStore'
import type {
  ChatMessage,
  ChatMessageStatus,
  ChatThreadSummary,
  GroupMemberEntry,
} from '@/types/chat'

/** Channel type used for every chat the backend creates. */
export const CHAT_CHANNEL_TYPE = 'messaging'

const LIST_EVENTS = new Set([
  'message.new',
  'message.updated',
  'message.deleted',
  'notification.message_new',
  'notification.added_to_channel',
  'notification.removed_from_channel',
  'channel.updated',
  'channel.deleted',
  'member.added',
  'member.removed',
  'member.updated',
  'read.updated',
])

/**
 * Events that change unread counts or read state without changing the channel list.
 * The list re-reads each channel's Stream state for these, instead of querying again.
 */
const COUNT_EVENTS = new Set([
  'message.read',
  'message.delivered',
  'notification.mark_read',
  'notification.mark_unread',
  'notification.message_new',
  'connection.ok',
])

/** A shared empty list, so memoized values do not change identity between renders. */
const NO_MESSAGES: LocalMessage[] = []

const THREAD_EVENTS = new Set([
  'message.new',
  'message.updated',
  'message.deleted',
  'message.read',
  'message.delivered',
  'channel.updated',
  'member.added',
  'member.removed',
  'member.updated',
  'read.updated',
  'notification.mark_read',
])

interface ChannelData {
  name?: string
  image?: string
  description?: string
  created_by?: { id?: string }
}

/** Members of a chat, as the roster shows them. */
export function toRoster(
  channel: Channel,
  meId: string | undefined,
): GroupMemberEntry[] {
  return Object.values(channel.state.members)
    .map((m) => ({
      memberId: m.user?.id ?? '',
      name: m.user?.name ?? m.user?.id ?? 'Member',
      avatarUrl: m.user?.image,
      isYou: m.user?.id === meId,
    }))
    .filter((entry) => entry.memberId.length > 0)
}

/** Connects the chat client for the signed-in member. */
export function useChatClient() {
  const user = useAuthStore((s) => s.user)
  const userId = user?.id
  const displayName = user?.displayName
  const avatarUrl = user?.avatarUrl
  const handle = user?.handle
  const [client, setClient] = useState<StreamChat | null>(null)
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    connectChat({ id: userId, displayName, avatarUrl, handle })
      .then((c) => {
        if (!cancelled) setClient(c)
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e)
      })
    return () => {
      cancelled = true
    }
  }, [userId, displayName, avatarUrl])

  return { client, userId, error }
}

function formatChatTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

const DAY_MS = 86_400_000

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
}

/** Day heading for a message: Today, Yesterday, or a date (with the year if it is not this year). */
function dayLabel(date: Date, now: Date = new Date()): string {
  const days = Math.round((startOfDay(now) - startOfDay(date)) / DAY_MS)
  if (days === 0) return 'Today'
  if (days === 1) return 'Yesterday'
  return date.toLocaleDateString([], {
    day: 'numeric',
    month: 'short',
    year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
  })
}

export function toThreadSummary(
  channel: Channel,
  meId: string | undefined,
): ChatThreadSummary {
  const members = Object.values(channel.state.members)
  const others = members.filter((m) => m.user?.id !== meId)
  const data = channel.data as ChannelData | undefined
  const isGroup = members.length > 2 || data?.name !== undefined
  const last = channel.messagePaginator.latestMessage
  const lastAt = last ? nsToDate(last.created_at) : undefined
  const otherUser = others[0]?.user

  return {
    id: channel.id ?? '',
    kind: isGroup ? 'group' : 'personal',
    memberId: isGroup ? undefined : otherUser?.id,
    title: isGroup
      ? (data?.name ?? 'Group chat')
      : (otherUser?.name ?? otherUser?.id ?? 'Chat'),
    // Show the member's readable handle, never the raw user ID.
    handle: (() => {
      const h = (otherUser as { handle?: unknown } | undefined)?.handle
      return typeof h === 'string' ? h : undefined
    })(),
    avatarUrl: isGroup ? data?.image : otherUser?.image,
    memberCount: members.length,
    preview: last?.text ?? '',
    time: lastAt ? formatChatTime(lastAt) : '',
    unreadCount: channel.countUnread(),
    circle: isGroup
      ? {
          isPrivate: true,
          hostedBy: '',
          description: data?.description ?? '',
        }
      : undefined,
  }
}

/**
 * Receipt state of one of my messages: 'read' once every other member has read it,
 * 'delivered' once every other member has received it, otherwise 'sent'.
 */
function receiptStatus(
  message: LocalMessage,
  channel: Channel | undefined,
  meId: string | undefined,
): ChatMessageStatus {
  if (!channel) return 'sent'
  const created = nsToDate(message.created_at).getTime()
  const others = Object.entries(channel.state.read).filter(
    ([id]) => id !== meId,
  )
  if (others.length === 0) return 'sent'
  const reached = (ts: Parameters<typeof nsToDate>[0] | undefined) =>
    ts !== undefined && nsToDate(ts).getTime() >= created
  if (others.every(([, r]) => reached(r.last_read))) return 'read'
  if (
    others.every(
      ([, r]) => reached(r.last_delivered_at) || reached(r.last_read),
    )
  )
    return 'delivered'
  return 'sent'
}

export function toChatMessage(
  message: LocalMessage,
  threadId: string,
  meId: string | undefined,
  channel?: Channel,
): ChatMessage {
  const fromMe = message.user?.id === meId
  const photo = (message.attachments ?? []).find(
    (a) => a.type === 'image' && (a.image_url || a.thumb_url),
  )
  const fileAttachment = (message.attachments ?? []).find(
    (a) => (a.type === 'file' || a.type === 'audio') && !!a.asset_url,
  )
  return {
    id: message.id,
    threadId,
    fromMe,
    senderId: message.user?.id,
    senderName: message.user?.name,
    senderAvatarUrl: message.user?.image,
    kind: fileAttachment ? 'file' : 'text',
    file: fileAttachment
      ? {
          name: (fileAttachment.title as string | undefined) ?? 'File',
          url: fileAttachment.asset_url as string,
          isAudio: fileAttachment.type === 'audio',
        }
      : undefined,
    link: linkPreview(message),
    content: message.type === 'deleted' ? undefined : message.text,
    image: photo
      ? { url: (photo.image_url ?? photo.thumb_url) as string }
      : undefined,
    time: formatChatTime(nsToDate(message.created_at)),
    status: fromMe ? receiptStatus(message, channel, meId) : undefined,
    quoted: message.quoted_message?.text,
    isPinned: message.pinned === true,
    deleted: message.type === 'deleted',
  }
}

/** Link preview Stream generated for a URL in the message (type 'og'), if any. */
function linkPreview(message: LocalMessage): ChatMessage['link'] {
  const og = (message.attachments ?? []).find((a) => a.type === 'og') as
    Record<string, unknown> | undefined
  if (!og) return undefined
  const url = (og.og_scrape_url ?? og.title_link ?? og.author_link) as
    string | undefined
  if (!url) return undefined
  return {
    title: (og.title as string | undefined) ?? url,
    url,
    imageUrl: og.image_url as string | undefined,
  }
}

interface PendingPhoto {
  id: string
  uri: string
  failed: boolean
  /** Set for a file or audio upload; the photo fields then only mark the local id. */
  file?: { name: string; isAudio: boolean }
}

/** A photo that is still uploading, shown straight away with its local image. */
function toPendingMessage(
  photo: PendingPhoto,
  threadId: string,
  meId: string | undefined,
): ChatMessage {
  const pending = !photo.failed
  if (photo.file) {
    return {
      id: photo.id,
      threadId,
      fromMe: true,
      senderId: meId,
      kind: 'file',
      file: { name: photo.file.name, url: '', isAudio: photo.file.isAudio },
      content: photo.failed ? "File didn't send" : undefined,
      time: photo.failed ? 'Failed' : 'Sending…',
      pending,
      status: undefined,
    }
  }
  return {
    id: photo.id,
    threadId,
    fromMe: true,
    senderId: meId,
    kind: 'text',
    content: photo.failed ? "Photo didn't send" : undefined,
    image: { url: photo.uri },
    time: photo.failed ? 'Failed' : 'Sending…',
    pending,
    status: undefined,
  }
}

const CHANNEL_PAGE_SIZE = 30

/** The member's chat list, newest first, kept in sync with Stream events. Loads more with offset paging. */
export function useChatChannels(client: StreamChat | null, userId?: string) {
  const [channels, setChannels] = useState<Channel[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  // How many channels are loaded, so live updates refresh the whole list in one request.
  const loadedCount = useRef(0)

  useEffect(() => {
    if (!client || !userId) return
    let cancelled = false

    const load = () =>
      client
        .queryChannelsAndHydrate({
          filter_conditions: {
            type: CHAT_CHANNEL_TYPE,
            members: { $in: [userId] },
          },
          sort: [{ field: 'last_message_at', direction: -1 }],
          limit: Math.max(CHANNEL_PAGE_SIZE, loadedCount.current),
          state: true,
          watch: true,
          presence: false,
        })
        .then((list) => {
          if (cancelled) return
          loadedCount.current = list.length
          setChannels(list)
          setHasMore(list.length >= CHANNEL_PAGE_SIZE)
          setError(null)
        })
        .catch((e: Error) => {
          if (!cancelled) setError(e)
        })
        .finally(() => {
          if (!cancelled) setLoading(false)
        })

    load()
    const sub = client.on((event) => {
      if (!event.type) return
      if (LIST_EVENTS.has(event.type)) load()
      else if (COUNT_EVENTS.has(event.type)) {
        // A new array makes the list re-read every channel's unread count from Stream state.
        setChannels((current) => [...current])
      }
    })
    return () => {
      cancelled = true
      sub.unsubscribe()
    }
  }, [client, userId, reloadKey])

  const reload = () => {
    setLoading(true)
    setReloadKey((k) => k + 1)
  }

  /** Appends the next page of channels (Stream offset paging). */
  const loadMore = async () => {
    if (!client || !userId || !hasMore || loadingMore) return
    setLoadingMore(true)
    try {
      const next = await client.queryChannelsAndHydrate({
        filter_conditions: {
          type: CHAT_CHANNEL_TYPE,
          members: { $in: [userId] },
        },
        sort: [{ field: 'last_message_at', direction: -1 }],
        limit: CHANNEL_PAGE_SIZE,
        offset: loadedCount.current,
        state: true,
        watch: true,
        presence: false,
      })
      const known = new Set(channels.map((c) => c.cid))
      const fresh = next.filter((c) => !known.has(c.cid))
      loadedCount.current += next.length
      setChannels((current) => [...current, ...fresh])
      setHasMore(next.length >= CHANNEL_PAGE_SIZE)
    } catch (e) {
      setError(e as Error)
    } finally {
      setLoadingMore(false)
    }
  }

  return { channels, loading, loadingMore, hasMore, error, reload, loadMore }
}

/** Display names of other members who are typing right now. */
function typingNamesOf(channel: Channel, meId: string | undefined): string[] {
  return Object.values(channel.state.typing)
    .filter((t) => !!t.user?.id && t.user.id !== meId)
    .map((t) => t.user?.name ?? 'Someone')
}

/** One chat: its summary and messages, with send, delete and pin actions. */
export function useChatThread(
  client: StreamChat | null,
  channelId: string,
  userId?: string,
) {
  const [channel, setChannel] = useState<Channel | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const [revision, setRevision] = useState(0)
  const [typingNames, setTypingNames] = useState<string[]>([])

  useEffect(() => {
    if (!client || !channelId) return
    let cancelled = false
    const ch = client.channel(CHAT_CHANNEL_TYPE, channelId)

    ch.watch()
      .then(() => {
        if (cancelled) return
        setChannel(ch)
        setError(null)
        setTypingNames(typingNamesOf(ch, client.user?.id))
        // Opening the chat clears its unread count.
        ch.markReadViaReporter().catch(() => undefined)
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    const sub = ch.on((event) => {
      if (event.type === 'message.new') {
        // Messages arriving while the chat is open are read immediately.
        ch.markReadViaReporter().catch(() => undefined)
      }
      if (event.type === 'typing.start' || event.type === 'typing.stop') {
        setTypingNames(typingNamesOf(ch, client.user?.id))
      }
      if (event.type && THREAD_EVENTS.has(event.type)) {
        setRevision((r) => r + 1)
      }
    })
    const unsubscribeState = ch.messagePaginator.state.subscribe(() => {
      setRevision((r) => r + 1)
    })
    // Coming back to the app with this chat open reads whatever arrived while it was in the background.
    const appSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') ch.markReadViaReporter().catch(() => undefined)
    })

    return () => {
      cancelled = true
      sub.unsubscribe()
      unsubscribeState()
      appSub.remove()
      ch.stopWatching().catch(() => undefined)
    }
  }, [client, channelId])

  // `revision` changes on every event and paginator update, so this re-reads the list.
  const latest: LocalMessage[] =
    channel && revision >= 0
      ? (channel.messagePaginator.state.getLatestValue().items ?? NO_MESSAGES)
      : NO_MESSAGES

  const send = async (text: string, quotedMessageId?: string) => {
    if (!channel) return
    await channel.sendMessage({
      message: {
        text,
        ...(quotedMessageId ? { quoted_message_id: quotedMessageId } : {}),
      },
    })
  }

  /** Uploads a picked photo to the channel, then posts it as an image message. */
  /** Photos still uploading (or failed), shown in the list before the server copy exists. */
  const [pendingPhotos, setPendingPhotos] = useState<PendingPhoto[]>([])

  const sendImage = async (uri: string) => {
    if (!channel) return
    const localId = `pending-${Date.now()}-${Math.random().toString(36).slice(2)}`
    setPendingPhotos((list) => [...list, { id: localId, uri, failed: false }])
    const name = uri.split('?')[0].split('/').pop() || `photo-${Date.now()}.jpg`
    const type = /\.png$/i.test(name) ? 'image/png' : 'image/jpeg'
    try {
      const upload = await channel.uploadImage({ file: { uri, name, type } })
      if (!upload.file) throw new Error('Upload returned no file')
      await channel.sendMessage({
        message: {
          attachments: [
            {
              type: 'image',
              image_url: upload.file,
              fallback: name,
              custom: {},
            },
          ],
        },
      })
      setPendingPhotos((list) => list.filter((p) => p.id !== localId))
    } catch (error) {
      setPendingPhotos((list) =>
        list.map((p) => (p.id === localId ? { ...p, failed: true } : p)),
      )
      throw error
    }
  }

  /** Uploads any picked file and posts it: audio files as audio, everything else as a file. */
  const sendFile = async (file: {
    uri: string
    name: string
    mimeType?: string
    size?: number
  }) => {
    if (!channel) return
    const mime = file.mimeType ?? 'application/octet-stream'
    const isAudio = mime.startsWith('audio/')
    // The file shows in the list at once with a spinner until the upload finishes.
    const localId = `pending-${Date.now()}-${Math.random().toString(36).slice(2)}`
    setPendingPhotos((list) => [
      ...list,
      {
        id: localId,
        uri: file.uri,
        failed: false,
        file: { name: file.name, isAudio },
      },
    ])
    try {
      const upload = await channel.uploadFile({
        file: { uri: file.uri, name: file.name, type: mime },
      })
      if (!upload.file) throw new Error('Upload returned no file')
      await channel.sendMessage({
        message: {
          attachments: [
            {
              type: isAudio ? 'audio' : 'file',
              asset_url: upload.file,
              title: file.name,
              custom: { mime_type: mime },
            },
          ],
        },
      })
      setPendingPhotos((list) => list.filter((p) => p.id !== localId))
    } catch (error) {
      setPendingPhotos((list) =>
        list.map((p) => (p.id === localId ? { ...p, failed: true } : p)),
      )
      throw error
    }
  }

  const remove = async (messageId: string) => {
    if (!client) return
    await client.deleteMessage({ id: messageId })
  }

  const togglePin = async (message: ChatMessage) => {
    if (!client) return
    if (message.isPinned) {
      await client.unpinMessage({ id: message.id })
    } else {
      await client.pinMessage({ id: message.id })
    }
  }

  // Rebuilt only when the paginator's list or the pending photos change, not on every render.
  const messages = useMemo(
    () => {
      // Put a day heading on the first message of each day, in the order the list shows them.
      const days = latest.map((m) => startOfDay(nsToDate(m.created_at)))
      const withDates = latest.map((m, i) => {
        const message = toChatMessage(
          m,
          channelId,
          userId,
          channel ?? undefined,
        )
        const date = nsToDate(m.created_at)
        const label =
          i === 0 || days[i] !== days[i - 1] ? dayLabel(date) : undefined
        return label ? { ...message, dateLabel: label } : message
      })
      const pending = pendingPhotos.map((p) =>
        toPendingMessage(p, channelId, userId),
      )
      const lastDay = days[days.length - 1]
      if (pending.length > 0 && lastDay !== startOfDay(new Date())) {
        pending[0] = { ...pending[0], dateLabel: 'Today' }
      }
      return [...withDates, ...pending]
    },
    // `latest` is the paginator's own array, so its identity changes only with its contents.
    // `revision` changes on read/delivery events, which move the receipt ticks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [latest, pendingPhotos, channelId, userId, channel, revision],
  )

  const data = channel?.data as ChannelData | undefined

  return {
    channel,
    thread: channel ? toThreadSummary(channel, userId) : undefined,
    roster: channel ? toRoster(channel, userId) : [],
    createdById: data?.created_by?.id,
    messages,
    loading,
    error,
    send,
    sendImage,
    remove,
    togglePin,
    sendFile,
    typingNames,
    // Call on every keystroke; the SDK throttles the typing.start events it sends.
    onKeystroke: () => {
      channel?.keystroke().catch(() => undefined)
    },
  }
}
