import { Text as RNText } from '@/components/ui/AppText'
import React from 'react'
import { act, render, screen } from '@testing-library/react-native'

import { useTheme } from '@/hooks/use-theme'
import { useAppearanceStore } from '@/store/useAppearanceStore'

function Probe() {
  const theme = useTheme()
  return <RNText testID="bg">{theme.bg}</RNText>
}

describe('appearance choice reaches components', () => {
  it('switches the theme background when the preference changes', async () => {
    await render(<Probe />)
    expect(screen.getByTestId('bg').props.children).toBe('#ECEDEF')

    await act(async () => {
      useAppearanceStore.getState().setPreference('dark')
    })
    expect(screen.getByTestId('bg').props.children).toBe('#000000')

    await act(async () => {
      useAppearanceStore.getState().setPreference('light')
    })
    expect(screen.getByTestId('bg').props.children).toBe('#ECEDEF')
  })
})
