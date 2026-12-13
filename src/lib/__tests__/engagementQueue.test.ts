const mockShowToast = jest.fn()
const mockAdd = jest.fn()
const mockRemove = jest.fn()

jest.mock('@/api/client', () => ({
  ApiError: class ApiError extends Error {},
}))
jest.mock('@/api/services/posts.service', () => ({
  postsApi: {
    addReaction: (...args: unknown[]) => mockAdd(...args),
    removeReaction: (...args: unknown[]) => mockRemove(...args),
  },
}))
jest.mock('@/store/useUIStore', () => ({
  useUIStore: { getState: () => ({ showToast: mockShowToast }) },
}))

import { toggleLike, resetEngagementQueue } from '../engagementQueue'
import { useEngagementStore } from '@/store/useEngagementStore'

const flush = async () => {
  for (let i = 0; i < 5; i++) {
    await new Promise<void>((r) => setImmediate(() => r()))
  }
}

const liked = (id: string) => useEngagementStore.getState().likedIds.has(id)

function deferred<T>() {
  let resolve!: (v: T) => void
  let reject!: (e: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

beforeEach(() => {
  jest.clearAllMocks()
  resetEngagementQueue()
  useEngagementStore.setState({ likedIds: new Set() })
})

describe('engagement queue', () => {
  it('updates the UI at once and sends the like', async () => {
    mockAdd.mockResolvedValue(undefined)
    toggleLike('p1')
    expect(liked('p1')).toBe(true)
    await flush()
    expect(mockAdd).toHaveBeenCalledWith('p1', 'LIKE')
    expect(liked('p1')).toBe(true)
    expect(mockShowToast).not.toHaveBeenCalled()
  })

  it('reverts the like and shows an error when the backend fails', async () => {
    mockAdd.mockRejectedValue(new Error('down'))
    toggleLike('p1')
    expect(liked('p1')).toBe(true)
    await flush()
    expect(liked('p1')).toBe(false)
    expect(mockShowToast).toHaveBeenCalledWith(
      'Could not update this like. Please try again.',
      'error',
    )
  })

  it('sends a tap-and-untap in order, so the server ends unliked', async () => {
    const first = deferred<void>()
    mockAdd.mockReturnValueOnce(first.promise)
    mockRemove.mockResolvedValue(undefined)
    toggleLike('p1') // like, request in flight
    toggleLike('p1') // unlike, queued behind it
    expect(liked('p1')).toBe(false)
    first.resolve(undefined)
    await flush()
    expect(mockAdd).toHaveBeenCalledTimes(1)
    expect(mockRemove).toHaveBeenCalledWith('p1', 'LIKE')
    expect(liked('p1')).toBe(false)
  })

  it('drops queued taps after a failure and returns to the confirmed state', async () => {
    const first = deferred<void>()
    mockAdd.mockReturnValueOnce(first.promise)
    toggleLike('p1') // like, in flight
    toggleLike('p1') // unlike, queued
    first.reject(new Error('down'))
    await flush()
    expect(mockRemove).not.toHaveBeenCalled()
    expect(liked('p1')).toBe(false)
    expect(mockShowToast).toHaveBeenCalledTimes(1)
  })
})
