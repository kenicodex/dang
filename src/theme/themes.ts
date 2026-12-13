/**
 * Semantic colour tokens for the two app themes. Components read these by role
 * (text, surface, border), never by raw hex, so one change here re-skins the app.
 *
 * Text pairs on background and surface meet WCAG AA (4.5:1). `textSoft` is for
 * hints and placeholders only. `textSoft` on light is lighter than AA on purpose,
 * and it must not carry information that is not repeated elsewhere.
 */

const lightValues = {
  bg: '#FFFFFF',
  bgAlt: '#F9FAFB',
  surface: '#FFFFFF',
  bgElevated: '#FFFFFF',
  bgSoft: '#F3F4F6',
  surfaceAlt: '#F3F4F6',
  surfaceElevated: '#FFFFFF',
  border: '#E5E7EB',
  borderAlt: '#F3F4F6',
  inputBg: '#F9FAFB',
  tabBar: '#FFFFFF',

  text: '#111827',
  textAlt: '#374151',
  textMuted: '#636A78',
  textSoft: '#858B98',
  textInverse: '#FFFFFF',

  brand: '#6660E0',
  brandText: '#423BD9',
  brandSoft: '#EFEEFC',
  onBrand: '#FFFFFF',

  success: '#059669',
  successSoft: '#D1FAE5',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  warning: '#B45309',
  warningSoft: '#FEF3C7',

  skeleton: '#E5E7EB',
  skeletonStrong: '#D1D5DB',
  overlay: 'rgba(17, 24, 39, 0.4)',
}

export type ThemeTokens = { [K in keyof typeof lightValues]: string }

export const lightTheme: ThemeTokens = lightValues

export const darkTheme: ThemeTokens = {
  bg: '#000000',
  bgAlt: '#0A0A0C',
  surface: '#1A1D27',
  bgElevated: '#2A2F3F',
  bgSoft: '#232735',
  surfaceAlt: '#232735',
  surfaceElevated: '#2A2F3F',
  border: '#2C3140',
  borderAlt: '#20242F',
  inputBg: '#1A1D27',
  tabBar: '#171A24',

  text: '#F5F6FA',
  textAlt: '#D6D9E3',
  textMuted: '#9AA1B2',
  textSoft: '#7A8194',
  textInverse: '#0E0F14',

  brand: '#6660E0',
  brandText: '#A8A3FF',
  brandSoft: '#262449',
  onBrand: '#FFFFFF',

  success: '#34D399',
  successSoft: '#0F3A2C',
  danger: '#F87171',
  dangerSoft: '#4A1D1D',
  warning: '#FBBF24',
  warningSoft: '#4A3A12',

  skeleton: '#222632',
  skeletonStrong: '#2E3341',
  overlay: 'rgba(0, 0, 0, 0.6)',
}

export const themes = { light: lightTheme as ThemeTokens, dark: darkTheme }

export type ResolvedScheme = keyof typeof themes

/** The user's choice. `system` follows the device setting. */
export type AppearancePreference = 'system' | 'light' | 'dark'

/** Turns the saved choice and the device setting into the scheme to draw. */
export function resolveScheme(
  preference: AppearancePreference,
  system: string | null | undefined,
): ResolvedScheme {
  if (preference === 'light' || preference === 'dark') return preference
  return system === 'dark' ? 'dark' : 'light'
}

/** Keys the Expo template components read (`text`, `background`, ...), mapped onto the tokens. */
export function toTemplateTokens(t: ThemeTokens) {
  return {
    text: t.text,
    background: t.bg,
    backgroundElement: t.surfaceAlt,
    backgroundSelected: t.border,
    textSecondary: t.textMuted,
  }
}
