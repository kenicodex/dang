import { StreamChat } from 'stream-chat'

import { chatApi } from '@/api/services/chat.service'

/**
 * One Stream Chat client for the app. The token comes from POST /chat/token and is
 * refreshed each time the member connects (after sign-in, or after sign-out clears it).
 */
let client: StreamChat | null = null
let connectedUserId: string | null = null
let pending: Promise<StreamChat> | null = null

export interface ChatIdentity {
  id: string
  displayName?: string
  avatarUrl?: string
  handle?: string
}

export function getChatClient(): StreamChat | null {
  return client
}

export function connectChat(identity: ChatIdentity): Promise<StreamChat> {
  if (client && connectedUserId === identity.id) return Promise.resolve(client)
  if (pending) return pending

  pending = (async () => {
    const { token, apiKey, userId } = await chatApi.createToken()
    const key = apiKey ?? process.env.EXPO_PUBLIC_STREAM_API_KEY
    if (!key) throw new Error('Chat is not configured for this build.')

    if (client && connectedUserId !== identity.id) {
      await client.disconnectUser()
      client = null
    }
    if (!client) client = new StreamChat(key)

    await client.connectUser(
      {
        id: userId ?? identity.id,
        name: identity.displayName,
        image: identity.avatarUrl,
        // Custom field: lets other members see a readable handle instead of the user ID.
        ...(identity.handle ? { handle: identity.handle } : {}),
      },
      token,
    )
    connectedUserId = identity.id
    return client
  })()

  return pending.finally(() => {
    pending = null
  })
}

export async function disconnectChat(): Promise<void> {
  const current = client
  client = null
  connectedUserId = null
  if (current) await current.disconnectUser()
}
