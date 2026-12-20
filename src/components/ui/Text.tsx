import { Text as RNText } from '@/components/ui/AppText'
import React from 'react'
import { TextProps, TextStyle, StyleProp, StyleSheet } from 'react-native'
import { useTheme } from '@/hooks/use-theme'

type Variant = 'h1' | 'h2' | 'h3' | 'body' | 'caption' | 'label'

interface TypographyProps extends TextProps {
  variant?: Variant
}

/**
 * When a caller sets a font size but no line height, the variant's line height (for example 22 for body)
 * can be shorter than the glyphs and clip large text and emoji. Scale the line height to the caller's size.
 */
export function fallbackLineHeight(
  style: StyleProp<TextStyle>,
): number | undefined {
  const flat = StyleSheet.flatten(style) as TextStyle | undefined
  if (!flat || flat.fontSize === undefined || flat.lineHeight !== undefined) {
    return undefined
  }
  return Math.ceil(flat.fontSize * 1.3)
}

export function Text({ variant = 'body', style, ...props }: TypographyProps) {
  const lineHeight = fallbackLineHeight(style)
  const theme = useTheme()
  const muted = variant === 'caption' || variant === 'label'
  return (
    <RNText
      style={[
        styles.base,
        { color: muted ? theme.textMuted : theme.text },
        styles[variant],
        lineHeight !== undefined && { lineHeight },
        style,
      ]}
      {...props}
    />
  )
}

const styles = StyleSheet.create({
  base: {},
  h1: {
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: -0.5,
    lineHeight: 38,
  },
  h2: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.3,
    lineHeight: 30,
  },
  h3: {
    fontSize: 18,
    fontWeight: '500',
    letterSpacing: -0.2,
    lineHeight: 24,
  },
  body: {
    fontSize: 15,
    fontWeight: '400',
    lineHeight: 22,
  },
  caption: {
    fontSize: 13,
    fontWeight: '400',
    lineHeight: 18,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
})
