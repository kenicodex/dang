/**
 * The active theme. Returns the design tokens for the scheme the user chose
 * (System, Light or Dark), plus the legacy keys the Expo template components use.
 */

import { useColorScheme } from 'react-native'

import { useAppearanceStore } from '@/store/useAppearanceStore'
import {
  resolveScheme,
  themes,
  toTemplateTokens,
  type ResolvedScheme,
} from '@/theme/themes'

const resolvedTokens: Record<ResolvedScheme, object> = {
  light: { ...themes.light, ...toTemplateTokens(themes.light) },
  dark: { ...themes.dark, ...toTemplateTokens(themes.dark) },
}

export function useResolvedScheme(): ResolvedScheme {
  const preference = useAppearanceStore((s) => s.preference)
  const system = useColorScheme()
  return resolveScheme(preference, system)
}

export function useTheme() {
  return resolvedTokens[useResolvedScheme()] as typeof themes.light &
    ReturnType<typeof toTemplateTokens>
}
