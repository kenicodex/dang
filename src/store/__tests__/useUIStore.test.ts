import { useUIStore } from '@/store'
import { comingSoon } from '@/components/ui/comingSoon'

describe('toast store', () => {
  beforeEach(() => {
    jest.useFakeTimers()
    useUIStore.setState({ toasts: [] })
  })
  afterEach(() => jest.useRealTimers())

  it('adds a toast and removes it after its duration', () => {
    useUIStore.getState().showToast('Hello', 'success', 1000)
    expect(useUIStore.getState().toasts).toHaveLength(1)
    expect(useUIStore.getState().toasts[0].message).toBe('Hello')

    jest.advanceTimersByTime(1000)
    expect(useUIStore.getState().toasts).toHaveLength(0)
  })

  it('comingSoon shows an info toast naming the feature', () => {
    comingSoon('Live events')
    const [toast] = useUIStore.getState().toasts
    expect(toast.message).toBe('Live events is coming soon.')
    expect(toast.type).toBe('info')
  })
})
