import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { ImageStyle, StyleProp, ViewStyle } from 'react-native'

import { Icon } from '@/components/ui/Icon'
import { colors } from '@/theme/colors'

// Light tint of the app primary, fading to white. Used when a course has no cover image.
const FALLBACK_GRADIENT = [
  colors.light.primary[200],
  colors.light.primary[50],
  '#FFFFFF',
] as const

interface CourseCoverProps {
  coverUrl?: string | null
  style: StyleProp<ImageStyle>
}

/** Course cover image, or a light primary gradient when the course has none. */
export function CourseCover({ coverUrl, style }: CourseCoverProps) {
  if (coverUrl) {
    return <Image source={{ uri: coverUrl }} style={style} contentFit="cover" />
  }
  return (
    <LinearGradient
      colors={FALLBACK_GRADIENT}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        style as StyleProp<ViewStyle>,
        { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
      ]}
    >
      <Icon
        name="photo"
        size={22}
        tintColor={colors.light.primary[300]}
        style={{ opacity: 0.7 }}
      />
    </LinearGradient>
  )
}
