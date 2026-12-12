import { Image } from 'expo-image'
import * as SplashScreen from 'expo-splash-screen'
import { useState } from 'react'
import { StyleSheet, View, useColorScheme } from 'react-native'
import Animated, { Easing, Keyframe } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'

import { colors } from '@/theme/colors'

// Fixed start scale. Previously derived from Dimensions at module load, which
// can read a bad value before the native window is laid out.
const INITIAL_SCALE_FACTOR = 10
const DURATION = 600

const logoSource = {
  light: require('@/assets/images/dang-logo-black.svg'),
  dark: require('@/assets/images/dang-logo-white.svg'),
}

const splashKeyframe = new Keyframe({
  0: {
    transform: [{ scale: 1 }],
    opacity: 1,
  },
  20: {
    opacity: 1,
  },
  100: {
    opacity: 0,
    easing: Easing.elastic(0.7),
  },
})

export function AnimatedSplashOverlay() {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light'
  const [animate, setAnimate] = useState(false)
  const [visible, setVisible] = useState(true)

  if (!visible) return null

  const image = (
    <Image
      style={styles.splashImage}
      contentFit="contain"
      source={logoSource[scheme]}
    />
  )

  return animate ? (
    <Animated.View
      entering={splashKeyframe.duration(DURATION).withCallback((finished) => {
        'worklet'
        if (finished) {
          scheduleOnRN(setVisible, false)
        }
      })}
      style={[styles.splashOverlay, { backgroundColor: colors[scheme].bg }]}
    >
      {image}
    </Animated.View>
  ) : (
    <View
      onLayout={() => {
        SplashScreen.hideAsync().finally(() => {
          setAnimate(true)
        })
      }}
      style={[styles.splashOverlay, { backgroundColor: colors[scheme].bg }]}
    >
      {image}
    </View>
  )
}

const keyframe = new Keyframe({
  0: {
    transform: [{ scale: INITIAL_SCALE_FACTOR }],
  },
  100: {
    transform: [{ scale: 1 }],
    easing: Easing.elastic(0.7),
  },
})

const logoKeyframe = new Keyframe({
  0: {
    transform: [{ scale: 1.3 }],
    opacity: 0,
  },
  40: {
    transform: [{ scale: 1.3 }],
    opacity: 0,
    easing: Easing.elastic(0.7),
  },
  100: {
    opacity: 1,
    transform: [{ scale: 1 }],
    easing: Easing.elastic(0.7),
  },
})

const glowKeyframe = new Keyframe({
  0: {
    transform: [{ rotateZ: '0deg' }],
  },
  100: {
    transform: [{ rotateZ: '7200deg' }],
  },
})

export function AnimatedIcon() {
  return (
    <View style={styles.iconContainer}>
      <Animated.View
        entering={glowKeyframe.duration(60 * 1000 * 4)}
        style={styles.glow}
      >
        <Image
          style={styles.glow}
          source={require('@/assets/images/logo-glow.png')}
        />
      </Animated.View>

      <Animated.View
        entering={keyframe.duration(DURATION)}
        style={styles.background}
      />
      <Animated.View
        style={styles.imageContainer}
        entering={logoKeyframe.duration(DURATION)}
      >
        <Image
          style={styles.image}
          source={require('@/assets/images/expo-logo.png')}
        />
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  imageContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  glow: {
    width: 201,
    height: 201,
    position: 'absolute',
  },
  iconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 128,
    height: 128,
    zIndex: 100,
  },
  image: {
    width: 76,
    height: 71,
  },
  splashImage: {
    width: 180,
    height: 60,
  },
  background: {
    borderRadius: 40,
    experimental_backgroundImage: `linear-gradient(180deg, #3C9FFE, #0274DF)`,
    width: 128,
    height: 128,
    position: 'absolute',
  },
  splashOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
})
