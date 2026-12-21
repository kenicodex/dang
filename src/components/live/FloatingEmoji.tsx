import { useEffect, useState } from 'react'
import { Animated } from 'react-native'

/** One emoji that drifts up the screen and fades out, then reports it is done. */
export function FloatingEmoji({
  emoji,
  left,
  onDone,
}: {
  emoji: string
  left: `${number}%`
  onDone: () => void
}) {
  // Created once; the interpolations are built with it so render never reads a ref.
  const [anim] = useState(() => {
    const progress = new Animated.Value(0)
    return {
      progress,
      opacity: progress.interpolate({
        inputRange: [0, 0.7, 1],
        outputRange: [1, 1, 0],
      }),
      translateY: progress.interpolate({
        inputRange: [0, 1],
        outputRange: [0, -280],
      }),
    }
  })
  useEffect(() => {
    const run = Animated.timing(anim.progress, {
      toValue: 1,
      duration: 2400,
      useNativeDriver: true,
    })
    run.start(({ finished }) => {
      if (finished) onDone()
    })
    return () => run.stop()
    // Runs once per emoji; onDone is stable enough for a one-shot animation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <Animated.Text
      style={{
        position: 'absolute',
        bottom: 170,
        left,
        fontSize: 34,
        opacity: anim.opacity,
        transform: [{ translateY: anim.translateY }],
      }}
    >
      {emoji}
    </Animated.Text>
  )
}
