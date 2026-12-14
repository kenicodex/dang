import type { ApiClientInterface } from '@/api/client'
import { createPostsService } from '@/api/services/posts.service'

describe('listUserReposts', () => {
  it('unwraps the { reposts: [...] } response into repost records', async () => {
    const repost = {
      id: 'r1',
      userId: 'u1',
      postId: 'p1',
      comment: 'Yes',
      spaceId: null,
      space: null,
      createdAt: '2026-12-14T01:23:59.040Z',
      post: { id: 'p1', body: 'Original', contentType: 'TEXT' },
    }
    const client = {
      get: jest.fn(() => Promise.resolve({ reposts: [repost] })),
    } as unknown as ApiClientInterface
    const api = createPostsService(client)
    const result = await api.listUserReposts('u1')
    expect(client.get).toHaveBeenCalledWith('/posts/user/u1/reposts')
    expect(result).toHaveLength(1)
    expect(result[0].post.id).toBe('p1')
    expect(result[0].comment).toBe('Yes')
  })
})
