import { StyleSheet, type TextStyle } from 'react-native'

/**
 * App font families.
 * Bold and large text use Plus Jakarta Sans; regular text uses Satoshi.
 * The names here must match the keys loaded in src/app/_layout.tsx.
 * Font files live in assets/fonts (Plus_Jakarta_Sans/static and satoshi).
 */
export const FONTS = {
  satoshiRegular: 'Satoshi-Regular',
  satoshiMedium: 'Satoshi-Medium',
  jakartaRegular: 'PlusJakartaSans-Regular',
  jakartaMedium: 'PlusJakartaSans-Medium',
  jakartaSemiBold: 'PlusJakartaSans-SemiBold',
  jakartaBold: 'PlusJakartaSans-Bold',
  jakartaExtraBold: 'PlusJakartaSans-ExtraBold',
} as const

/** Text at or above this size counts as large and uses Plus Jakarta Sans. */
export const LARGE_TEXT_SIZE = 18

/** React Native's default font size when a style sets none. */
const DEFAULT_FONT_SIZE = 14

function numericWeight(weight: TextStyle['fontWeight']): number {
  switch (weight) {
    case undefined:
    case 'normal':
      return 400
    case 'bold':
      return 700
    default:
      return Number(weight) || 400
  }
}

/** Picks the font family for a text style from its weight and size. */
export function fontFamilyFor(style: TextStyle): string {
  const weight = numericWeight(style.fontWeight)
  const size = style.fontSize ?? DEFAULT_FONT_SIZE
  const isBold = weight >= 600
  const isLarge = size >= LARGE_TEXT_SIZE

  if (isBold || isLarge) {
    if (weight >= 800) return FONTS.jakartaExtraBold
    if (weight >= 700) return FONTS.jakartaBold
    if (weight >= 600) return FONTS.jakartaSemiBold
    if (weight >= 500) return FONTS.jakartaMedium
    return FONTS.jakartaRegular
  }
  return weight >= 500 ? FONTS.satoshiMedium : FONTS.satoshiRegular
}

/**
 * Returns the style with the right font family filled in. A family the caller
 * already set (for example monospace) is kept.
 */
export function withAppFont(style: unknown): TextStyle {
  const flat = (StyleSheet.flatten(style as TextStyle) ?? {}) as TextStyle
  if (flat.fontFamily) return flat
  return { ...flat, fontFamily: fontFamilyFor(flat) }
}
