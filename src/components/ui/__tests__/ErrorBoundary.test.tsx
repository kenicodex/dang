import { Text } from '@/components/ui/AppText'
import { fireEvent, render, screen } from '@testing-library/react-native'

import { ErrorBoundary } from '../ErrorBoundary'

jest.mock('@/lib/errorReporting', () => ({ reportError: jest.fn() }))

let shouldThrow = true
function Flaky() {
  if (shouldThrow) throw new Error('boom')
  return <Text>recovered</Text>
}

describe('ErrorBoundary', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
    shouldThrow = true
  })
  afterEach(() => jest.restoreAllMocks())

  it('shows the fallback when a child throws', async () => {
    await render(
      <ErrorBoundary>
        <Flaky />
      </ErrorBoundary>,
    )
    expect(screen.getByText('Something went wrong')).toBeTruthy()
  })

  it('recovers when "Try again" is pressed after the cause is fixed', async () => {
    await render(
      <ErrorBoundary>
        <Flaky />
      </ErrorBoundary>,
    )
    shouldThrow = false
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('recovered')).toBeTruthy()
  })

  it('renders nothing in silent mode', async () => {
    await render(
      <ErrorBoundary variant="silent">
        <Flaky />
      </ErrorBoundary>,
    )
    expect(screen.queryByText('Something went wrong')).toBeNull()
  })
})
