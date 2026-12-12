import { resolveContentState } from '../ContentState'

describe('resolveContentState', () => {
  it('shows loading before anything else, even when empty is also true', () => {
    expect(
      resolveContentState({ isLoading: true, isEmpty: true, isError: true }),
    ).toBe('loading')
  })

  it('shows error after loading finishes', () => {
    expect(resolveContentState({ isLoading: false, isError: true })).toBe(
      'error',
    )
  })

  it('shows empty only after a response with no items', () => {
    expect(resolveContentState({ isLoading: false, isEmpty: true })).toBe(
      'empty',
    )
  })

  it('shows content when neither loading, error nor empty', () => {
    expect(resolveContentState({ isLoading: false })).toBe('ready')
  })
})
