import type { ApiClientInterface } from '@/api/client'
import { createChatService } from '@/api/services/chat.service'

type Call = { method: string; path: string; body?: unknown; query?: unknown }

/** A fake client that records each call and answers with `response`. */
function recordingClient(response: unknown = {}) {
  const calls: Call[] = []
  const record =
    (method: string) =>
    (path: string, bodyOrQuery?: unknown, _opts?: unknown) => {
      calls.push(
        method === 'get'
          ? { method, path, query: bodyOrQuery }
          : { method, path, body: bodyOrQuery },
      )
      return Promise.resolve(response)
    }
  const client = {
    get: record('get'),
    post: record('post'),
    put: record('put'),
    patch: record('patch'),
    delete: (path: string) => {
      calls.push({ method: 'delete', path })
      return Promise.resolve(response)
    },
  } as unknown as ApiClientInterface
  return { client, calls }
}

describe('chat service', () => {
  it('connects the chat client with a token', async () => {
    const { client, calls } = recordingClient({ token: 't' })
    const token = await createChatService(client).createToken()
    expect(calls).toEqual([
      { method: 'post', path: '/chat/token', body: undefined },
    ])
    expect(token.token).toBe('t')
  })

  it('starts a direct message with the member id in the path', async () => {
    const { client, calls } = recordingClient({ channelId: 'c1' })
    await createChatService(client).startDirectMessage('user 1')
    expect(calls[0]).toMatchObject({
      method: 'post',
      path: '/chat/dm/user%201',
    })
  })

  it('creates a group with the spec body', async () => {
    const { client, calls } = recordingClient({ channelId: 'g1' })
    const input = { name: 'Friends', memberIds: ['a', 'b'] }
    await createChatService(client).createGroup(input)
    expect(calls[0]).toEqual({
      method: 'post',
      path: '/chat/groups',
      body: input,
    })
  })

  it('updates group details, invite settings and members', async () => {
    const { client, calls } = recordingClient({ enabled: true })
    const svc = createChatService(client)
    await svc.updateGroup('g1', { name: 'New name', removePhoto: true })
    await svc.getInviteLink('g1')
    await svc.setInviteLinkEnabled('g1', false)
    await svc.resetInviteLink('g1')
    await svc.addGroupMembers('g1', { memberIds: ['a'] })
    await svc.leaveGroup('g1')
    await svc.removeGroupMember('g1', 'm 2')
    expect(calls).toEqual([
      {
        method: 'patch',
        path: '/chat/groups/g1',
        body: { name: 'New name', removePhoto: true },
      },
      { method: 'get', path: '/chat/groups/g1/invite', query: undefined },
      {
        method: 'patch',
        path: '/chat/groups/g1/invite',
        body: { enabled: false },
      },
      { method: 'post', path: '/chat/groups/g1/invite/reset', body: undefined },
      {
        method: 'patch',
        path: '/chat/groups/g1/members',
        body: { memberIds: ['a'] },
      },
      { method: 'delete', path: '/chat/groups/g1/members/me' },
      { method: 'delete', path: '/chat/groups/g1/members/m%202' },
    ])
  })

  it('joins a group by its invite token', async () => {
    const { client, calls } = recordingClient({ channelId: 'g1' })
    await createChatService(client).joinGroupByToken('tok en')
    expect(calls[0]).toMatchObject({
      method: 'post',
      path: '/chat/join/tok%20en',
    })
  })

  it('stars and unstars a chat', async () => {
    const { client, calls } = recordingClient()
    const svc = createChatService(client)
    await svc.star('c1')
    await svc.unstar('c1')
    expect(calls).toEqual([
      { method: 'put', path: '/chat/c1/star', body: undefined },
      { method: 'delete', path: '/chat/c1/star' },
    ])
  })

  it('reads starred chats as a list and call history as a cursor page', async () => {
    const starred = recordingClient([{ channelId: 'c1' }, null])
    expect(await createChatService(starred.client).listStarred()).toEqual([
      { channelId: 'c1' },
    ])
    expect(starred.calls[0]).toMatchObject({
      method: 'get',
      path: '/chat/starred',
    })

    const calls = recordingClient({ items: [{ id: 'x' }], nextCursor: 'n' })
    const page = await createChatService(calls.client).listCalls({
      limit: 10,
    })
    expect(page.items).toEqual([{ id: 'x' }])
    expect(page.nextCursor).toBe('n')
    expect(calls.calls[0]).toMatchObject({
      method: 'get',
      path: '/chat/calls',
      query: { limit: 10 },
    })
  })

  it('starts, joins and ends a call for a chat', async () => {
    const { client, calls } = recordingClient({ callId: 'call' })
    const svc = createChatService(client)
    await svc.startCall('c1')
    await svc.joinCall('c1')
    await svc.endCall('c1')
    expect(calls).toEqual([
      { method: 'post', path: '/chat/c1/call', body: undefined },
      { method: 'post', path: '/chat/c1/call/join', body: undefined },
      { method: 'delete', path: '/chat/c1/call' },
    ])
  })
})
