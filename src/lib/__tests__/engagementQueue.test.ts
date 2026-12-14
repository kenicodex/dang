const mockShowToast = jest.fn()
const mockAddReaction = jest.fn()
const mockRemoveReaction = jest.fn()
const mockSave = jest.fn()
const mockUnsave = jest.fn()
const mockRepost = jest.fn()

jest.mock('@/api/client', () => ({
  ApiError: class ApiError extends Error {},
}))
jest.mock('@/api/services/posts.service', () => ({
  postsApi: {
    addReaction: (...args: unknown[]) => mockAddReaction(...args),
    removeReaction: (...args: unknown[]) => mockRemoveReaction(...args),
    savePost: (...args: unknown[]) => mockSave(...args),
    unsavePost: (...args: unknown[]) => mockUnsave(...args),
    repostPost: (...args: unknown[]) => mockRepost(...args),
  },
}))
jest.mock('@/store/useUIStore', () => ({
  useUIStore: { getState: () => ({ showToast: mockShowToast }) },
}))

import {
  repostPost,
  resetEngagementQueue,
  toggleLike,
  toggleSave,
} from '../engagementQueue'
import { useEngagementStore } from '@/store/useEngagementStore'

const flush = async () => {
  for (let i = 0; i < 5; i++) {
    await new Promise<void>((r) => setImmediate(() => r()))
  }
}

const override = (id: string) => useEngagementStore.getState().overrides[id]

function deferred<T>() {
  let resolve!: (v: T) => void
  const promise = new Promise<T>((res) => {
    resolve = res
  })
  return { promise, resolve }
}

beforeEach(() => {
  jest.clearAllMocks()
  resetEngagementQueue()
  useEngagementStore.setState({ overrides: {} })
})

describe('like', () => {
  it('shows the change at once and sends it', async () => {
    mockAddReaction.mockResolvedValue(undefined)
    toggleLike('p1', false)
    expect(override('p1')?.liked).toBe(true)
    await flush()
    expect(mockAddReaction).toHaveBeenCalledWith('p1', 'LIKE')
    expect(mockShowToast).not.toHaveBeenCalled()
  })

  it('rolls back and shows an error when the backend fails', async () => {
    mockAddReaction.mockRejectedValue(new Error('down'))
    toggleLike('p1', false)
    await flush()
    expect(override('p1')?.liked).toBe(false)
    expect(mockShowToast).toHaveBeenCalledWith(expect.any(String), 'error')
  })

  it('merges taps made while a request is in flight', async () => {
    const first = deferred<void>()
    mockAddReaction.mockReturnValueOnce(first.promise)
    mockRemoveReaction.mockResolvedValue(undefined)
    toggleLike('p1', false) // on, request starts
    toggleLike('p1', true) // off again while in flight
    first.resolve()
    await flush()
    expect(mockAddReaction).toHaveBeenCalledTimes(1)
    expect(mockRemoveReaction).toHaveBeenCalledWith('p1', 'LIKE')
    expect(override('p1')?.liked).toBe(false)
  })
})

describe('save', () => {
  it('saves and unsaves through the save routes', async () => {
    mockSave.mockResolvedValue(undefined)
    mockUnsave.mockResolvedValue(undefined)
    toggleSave('p2', false)
    expect(override('p2')?.saved).toBe(true)
    await flush()
    expect(mockSave).toHaveBeenCalledWith('p2')
    toggleSave('p2', true)
    await flush()
    expect(mockUnsave).toHaveBeenCalledWith('p2')
  })

  it('rolls back a failed save', async () => {
    mockSave.mockRejectedValue(new Error('down'))
    toggleSave('p2', false)
    await flush()
    expect(override('p2')?.saved).toBe(false)
  })
})

describe('repost', () => {
  it('reposts once and says so on a second tap instead of sending again', async () => {
    mockRepost.mockResolvedValue(undefined)
    repostPost('p3', false)
    repostPost('p3', true)
    await flush()
    expect(mockRepost).toHaveBeenCalledTimes(1)
    expect(override('p3')?.reposted).toBe(true)
    expect(mockShowToast).toHaveBeenCalledWith(
      'You already reposted this.',
      'info',
    )
  })
})
