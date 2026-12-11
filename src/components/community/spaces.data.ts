import { colors } from '@/theme/colors'

export const CATEGORIES = ['All', 'Finance', 'Business', 'Networking', 'Social']

export const CATEGORY_STYLE: Record<
  string,
  { gradient: [string, string]; emoji: string }
> = {
  Finance: {
    gradient: [colors.light.primary[400], colors.light.primary[800]],
    emoji: '💰',
  },
  Business: {
    gradient: [colors.light.tertiary[400], colors.light.tertiary[800]],
    emoji: '🚀',
  },
  Networking: {
    gradient: [colors.light.secondary[400], colors.light.secondary[700]],
    emoji: '📈',
  },
  Social: {
    gradient: [colors.light.tertiary[400], colors.light.primary[700]],
    emoji: '👭',
  },
}
