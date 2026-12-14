import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react-native'

import { DangHub } from '@/components/home/DangHub'

const mockMutate = jest.fn()

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }))
jest.mock('@/api/hooks/learning.hooks', () => ({
  useCourses: () => ({ data: undefined }),
}))
jest.mock('@/api/hooks/users.hooks', () => ({
  useRecommendations: () => ({ data: [], isLoading: false }),
}))
jest.mock('@/api/hooks/spaces.hooks', () => ({
  useSpaces: () => ({ data: undefined }),
}))
jest.mock('@/api/hooks/journey.hooks', () => ({
  useJourneyToday: () => ({ data: undefined }),
}))
jest.mock('@/api/hooks/streaks.hooks', () => ({
  useCheckInMutation: () => ({ mutate: mockMutate }),
}))

describe('DangHub', () => {
  beforeEach(() => mockMutate.mockClear())

  it('renders and a mood tap sends a check-in', async () => {
    await render(<DangHub />)
    const great = screen.getByRole('button', { name: /great/i })
    fireEvent.press(great)
    expect(mockMutate).toHaveBeenCalledWith(
      { mood: 'GREAT' },
      expect.anything(),
    )
  })
})
