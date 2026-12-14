import type { ApiClientInterface } from '@/api/client'
import { createDirectoryService } from '@/api/services/directory.service'

type Call = { method: string; path: string; body?: unknown; query?: unknown }

function recordingClient(response: unknown = {}) {
  const calls: Call[] = []
  const record = (method: string) => (path: string, bodyOrQuery?: unknown) => {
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
    patch: record('patch'),
    delete: (path: string) => {
      calls.push({ method: 'delete', path })
      return Promise.resolve(response)
    },
  } as unknown as ApiClientInterface
  return { client, calls }
}

describe('directory service', () => {
  it('lists businesses with filters', async () => {
    const { client, calls } = recordingClient({ items: [] })
    const api = createDirectoryService(client)
    await api.listBusinesses({ q: 'interiors', verifiedOnly: true, page: 2 })
    expect(calls[0]).toMatchObject({
      method: 'get',
      path: '/directory/businesses',
      query: { q: 'interiors', verifiedOnly: true, page: 2 },
    })
  })

  it('saves and unsaves a business on the save route', async () => {
    const { client, calls } = recordingClient({})
    const api = createDirectoryService(client)
    await api.saveBusiness('b1')
    await api.unsaveBusiness('b1')
    expect(calls.map((c) => [c.method, c.path])).toEqual([
      ['post', '/directory/businesses/b1/save'],
      ['delete', '/directory/businesses/b1/save'],
    ])
  })

  it('sends the QR source and the insights window', async () => {
    const { client, calls } = recordingClient({})
    const api = createDirectoryService(client)
    await api.getBusiness('b1', 'qr')
    await api.getInsights('b1', 90)
    expect(calls[0]).toMatchObject({
      path: '/directory/businesses/b1',
      query: { source: 'qr' },
    })
    expect(calls[1]).toMatchObject({
      path: '/directory/businesses/b1/insights',
      query: { days: 90 },
    })
  })

  it('posts a verification request and resubmits on PATCH', async () => {
    const { client, calls } = recordingClient({})
    const api = createDirectoryService(client)
    await api.requestVerification('b1', {
      cacNumber: 'RC 1',
      proofUploadId: 'u1',
    })
    await api.resubmitVerification('b1', { note: 'fixed' })
    expect(calls[0]).toMatchObject({
      method: 'post',
      path: '/directory/businesses/b1/verification',
    })
    expect(calls[1]).toMatchObject({
      method: 'patch',
      path: '/directory/businesses/b1/verification',
    })
  })

  it('encodes ids in paths', async () => {
    const { client, calls } = recordingClient({})
    const api = createDirectoryService(client)
    await api.deleteBusiness('a/b')
    expect(calls[0].path).toBe('/directory/businesses/a%2Fb')
  })
})
