import { useEffect, useMemo, useState } from 'react'
import { nsToDate } from 'stream-chat'
import type { Channel, LocalMessage, StreamChat } from 'stream-chat'

import { connectChat } from '@/lib/chat/chatClient'
import { useAuthStore } from '@/store/useAuthStore'
import type {
  ChatMessage,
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

/** A shared empty list, so memoized values do not change identity between renders. */
const NO_MESSAGES: LocalMessage[] = []

const THREAD_EVENTS = new Set([
  'message.new',
  'message.updated',
  'message.deleted',
  'channel.updated',
  'member.added',
  'member.removed',
  'member.updated',
  'read.updated',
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

export function toChatMessage(
  message: LocalMessage,
  threadId: string,
  meId: string | undefined,
): ChatMessage {
  const fromMe = message.user?.id === meId
  const photo = (message.attachments ?? []).find(
    (a) => a.type === 'image' && (a.image_url || a.thumb_url),
  )
  return {
    id: message.id,
    threadId,
    fromMe,
    senderId: message.user?.id,
    senderName: message.user?.name,
    senderAvatarUrl: message.user?.image,
    kind: 'text',
    content: message.type === 'deleted' ? undefined : message.text,
    image: photo
      ? { url: (photo.image_url ?? photo.thumb_url) as string }
      : undefined,
    time: formatChatTime(nsToDate(message.created_at)),
    status: fromMe ? 'sent' : undefined,
    quoted: message.quoted_message?.text,
    isPinned: message.pinned === true,
  }
}

interface PendingPhoto {
  id: string
  uri: string
  failed: boolean
}

/** A photo that is still uploading, shown straight away with its local image. */
function toPendingMessage(
  photo: PendingPhoto,
  threadId: string,
  meId: string | undefined,
): ChatMessage {
  return {
    id: photo.id,
    threadId,
    fromMe: true,
    senderId: meId,
    kind: 'text',
    content: photo.failed ? "Photo didn't send" : undefined,
    image: { url: photo.uri },
    time: photo.failed ? 'Failed' : 'Sending…',
    status: undefined,
  }
}

/** The member's chat list, newest first, kept in sync with Stream events. */
export function useChatChannels(client: StreamChat | null, userId?: string) {
  const [channels, setChannels] = useState<Channel[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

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
          limit: 30,
          state: true,
          watch: true,
          presence: false,
        })
        .then((list) => {
          if (cancelled) return
          setChannels(list)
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
      if (event.type && LIST_EVENTS.has(event.type)) load()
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

  return { channels, loading, error, reload }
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

  useEffect(() => {
    if (!client || !channelId) return
    let cancelled = false
    const ch = client.channel(CHAT_CHANNEL_TYPE, channelId)

    ch.watch()
      .then(() => {
        if (cancelled) return
        setChannel(ch)
        setError(null)
        // Opening the chat clears its unread count.
        ch.markRead().catch(() => undefined)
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
        ch.markRead().catch(() => undefined)
      }
      if (event.type && THREAD_EVENTS.has(event.type)) {
        setRevision((r) => r + 1)
      }
    })
    const unsubscribeState = ch.messagePaginator.state.subscribe(() => {
      setRevision((r) => r + 1)
    })

    return () => {
      cancelled = true
      sub.unsubscribe()
      unsubscribeState()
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
    () => [
      ...latest.map((m) => toChatMessage(m, channelId, userId)),
      ...pendingPhotos.map((p) => toPendingMessage(p, channelId, userId)),
    ],
    // `latest` is the paginator's own array, so its identity changes only with its contents.
    [latest, pendingPhotos, channelId, userId],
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
  }
}
