import React from 'react'
import { View, StyleSheet, StyleProp, ViewStyle } from 'react-native'
import { Image, type ImageProps } from 'expo-image'
import { Text } from './Text'
import { colors } from '@/theme/colors'

type Size = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

interface AvatarProps {
  source?: ImageProps['source']
  initials?: string
  uri?: string
  size?: Size
  ring?: boolean
  style?: StyleProp<ViewStyle>
}

export function Avatar({
  source,
  initials,
  uri,
  size = 'md',
  ring,
  style,
}: AvatarProps) {
  return (
    <View style={[styles[size], ring && styles.ring, style]}>
      {source ? (
        <Image
          source={source}
          style={styles[size]}
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={150}
        />
      ) : uri ? (
        <Image
          source={{ uri }}
          style={styles[size]}
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={150}
          recyclingKey={uri}
        />
      ) : (
        <View style={[styles[size], styles.fallback]}>
          {/* The fallback circle is always light, so its initials always use the light-mode text color. */}
          <Text style={[styles[`initials_${size}`], styles.initialsText]}>
            {initials}
          </Text>
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  xs: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  sm: {
    width: 26,
    height: 26,
    borderRadius: 13,
  },
  md: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  lg: {
    width: 52,
    height: 52,
    borderRadius: 26,
  },
  xl: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  ring: {
    borderWidth: 3,
    borderColor: colors.light.primary[500],
  },
  initialsText: {
    color: colors.light.text,
  },
  fallback: {
    backgroundColor: colors.light.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials_xs: {
    fontSize: 8,
    lineHeight: 10,
    textAlign: 'center',
    includeFontPadding: false,
    fontWeight: '700',
  },
  initials_sm: {
    fontSize: 10,
    lineHeight: 12,
    textAlign: 'center',
    includeFontPadding: false,
    fontWeight: '700',
  },
  initials_md: {
    fontSize: 13,
    lineHeight: 16,
    textAlign: 'center',
    includeFontPadding: false,
    fontWeight: '700',
  },
  initials_lg: {
    fontSize: 20,
    lineHeight: 25,
    textAlign: 'center',
    includeFontPadding: false,
    fontWeight: '800',
  },
  initials_xl: {
    fontSize: 30,
    lineHeight: 38,
    textAlign: 'center',
    includeFontPadding: false,
    fontWeight: '900',
  },
})
