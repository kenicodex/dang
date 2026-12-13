import { darkTheme, lightTheme } from './themes'

export const primary = {
  50: '#EFEEFC',
  100: '#DAD9F8',
  200: '#B9B6F1',
  300: '#9894EA',
  400: '#807BE5',
  500: '#6660E0',
  600: '#423BD9',
  700: '#2D25C0',
  800: '#231D95',
  900: '#181466',
}

const secondary = {
  50: '#EDE9FE',
  100: '#DDD6FE',
  200: '#C4B5FD',
  400: '#A78BFA',
  500: '#8B5CF6',
  700: '#6D28D9',
}

const tertiary = {
  50: '#D1FAE5',
  100: '#A7F3D0',
  400: '#34D399',
  600: '#059669',
  800: '#065F46',
}

const neutral = {
  white: '#FFFFFF',
  background: '#F9FAFB',
  surface: '#F3F4F6',
  border: '#E5E7EB',
  muted: '#D1D5DB',
  placeholder: '#9CA3AF',
  secondaryText: '#6B7280',
  dark: '#374151',
  black: '#1A1A1A',
}

const semantic = {
  successBg: '#D1FAE5',
  success: '#10B981',
  errorBg: '#FEE2E2',
  error: '#EF4444',
  warningBg: '#FEF3C7',
  warning: '#F59E0B',
  infoBg: '#DBEAFE',
  info: '#3B82F6',
}

/**
 * Per-scheme tokens. Role tokens come from `theme/themes.ts`, so `colors.light.text`
 * and `colors.dark.text` are the same values `useTheme()` returns for each scheme.
 */
export const colors = {
  light: {
    primary,
    secondary,
    tertiary,
    neutral,
    semantic,
    ...lightTheme,
    danger: lightTheme.danger,
  },
  dark: {
    primary,
    secondary,
    tertiary,
    neutral,
    semantic,
    ...darkTheme,
    danger: darkTheme.danger,
  },
}

export type ColorScheme = keyof typeof colors
