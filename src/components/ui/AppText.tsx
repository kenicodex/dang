import { forwardRef } from 'react'
import {
  Text as RNText,
  TextInput as RNTextInput,
  type TextInputProps,
  type TextProps,
} from 'react-native'

import { withAppFont } from '@/theme/fonts'

/**
 * Drop-in replacements for React Native's Text and TextInput that apply the app's
 * fonts: Plus Jakarta Sans for bold and large text, Satoshi for regular text.
 */
export const Text = forwardRef<RNText, TextProps>(function Text(
  { style, ...props },
  ref,
) {
  return <RNText ref={ref} style={withAppFont(style)} {...props} />
})

export const TextInput = forwardRef<RNTextInput, TextInputProps>(
  function TextInput({ style, ...props }, ref) {
    return <RNTextInput ref={ref} style={withAppFont(style)} {...props} />
  },
)
