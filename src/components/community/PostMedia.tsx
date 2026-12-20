import { openImageViewer } from '@/components/ui/ImageViewer'
import { Icon } from '@/components/ui/Icon'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'
import { colors } from '@/theme/colors'
import { Image } from 'expo-image'
import { useEffect, useState } from 'react'
import {
  LayoutChangeEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native'

const ASPECT = 4 / 3

interface PostMediaProps {
  mediaUrls: string[]
  onPress?: () => void
}

const VIDEO_EXT = /\.(mp4|mov|m4v|webm|avi|mkv)(\?|$)/i
const AUDIO_EXT = /\.(m4a|mp3|wav|aac|ogg|caf)(\?|$)/i

type MediaKind = 'image' | 'video' | 'audio'

function kindOf(url: string): MediaKind {
  if (VIDEO_EXT.test(url)) return 'video'
  if (AUDIO_EXT.test(url)) return 'audio'
  return 'image'
}

/**
 * A post's media as a swipeable slider: one page per image or video, with a
 * position counter and dots. Audio files are listed below the slider.
 */
export function PostMedia({ mediaUrls, onPress }: PostMediaProps) {
  const theme = useTheme()
  const [width, setWidth] = useState(0)
  const [page, setPage] = useState(0)
  const [failed, setFailed] = useState<Record<string, true>>({})

  const media = mediaUrls.map((url) => ({ url, kind: kindOf(url) }))
  const visual = media.filter((m) => m.kind !== 'audio')
  const audio = media.filter((m) => m.kind === 'audio')

  // Warm the cache for every slide so swiping shows the image straight away.
  const urlKey = visual.map((m) => m.url).join('|')
  useEffect(() => {
    void Image.prefetch(urlKey.split('|').filter(Boolean))
  }, [urlKey])

  if (visual.length === 0 && audio.length === 0) return null

  const onLayout = (event: LayoutChangeEvent) =>
    setWidth(event.nativeEvent.layout.width)

  const onScrollEnd = (offsetX: number) => {
    if (width > 0) setPage(Math.round(offsetX / width))
  }

  return (
    <View style={styles.wrap}>
      {visual.length > 0 && (
        <View style={styles.slider} onLayout={onLayout}>
          {width > 0 && (
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) =>
                onScrollEnd(e.nativeEvent.contentOffset.x)
              }
              decelerationRate="fast"
              style={{ width, height: width / ASPECT }}
            >
              {visual.map((item) => {
                return (
                  <View
                    key={item.url}
                    style={[
                      styles.page,
                      {
                        width,
                        height: width / ASPECT,
                        backgroundColor: theme.surfaceAlt,
                      },
                    ]}
                  >
                    {failed[item.url] ? (
                      <View style={[StyleSheet.absoluteFill, styles.center]}>
                        <Icon
                          name="photo"
                          size={28}
                          tintColor={theme.textSoft}
                        />
                        <Text variant="caption">Image unavailable </Text>
                      </View>
                    ) : (
                      <Pressable
                        style={StyleSheet.absoluteFill}
                        accessibilityRole="image"
                        accessibilityLabel="Open image"
                        onPress={() =>
                          item.kind === 'image' &&
                          openImageViewer(
                            visual
                              .filter((m) => m.kind === 'image')
                              .map((m) => m.url),
                            visual
                              .filter((m) => m.kind === 'image')
                              .findIndex((m) => m.url === item.url),
                          )
                        }
                      >
                        <Image
                          source={{ uri: item.url }}
                          style={{ width, height: width / ASPECT }}
                          contentFit="cover"
                          transition={150}
                          onError={() =>
                            setFailed((prev) => ({ ...prev, [item.url]: true }))
                          }
                        />
                      </Pressable>
                    )}
                    {item.kind === 'video' && (
                      <View style={[StyleSheet.absoluteFill, styles.center]}>
                        <View style={styles.playButton}>
                          <Icon
                            name="play.fill"
                            size={22}
                            tintColor={colors.light.neutral.white}
                          />
                        </View>
                      </View>
                    )}
                  </View>
                )
              })}
            </ScrollView>
          )}

          {visual.length > 1 && (
            <>
              <View style={styles.counter}>
                <Text style={styles.counterText}>
                  {page + 1}/{visual.length}
                </Text>
              </View>
              <View style={styles.dots}>
                {visual.map((item, index) => (
                  <View
                    key={item.url}
                    style={[
                      styles.dot,
                      index === page ? styles.dotActive : styles.dotIdle,
                    ]}
                  />
                ))}
              </View>
            </>
          )}
        </View>
      )}

      {audio.map((item) => (
        <View
          key={item.url}
          style={[styles.audioRow, { backgroundColor: theme.surfaceAlt }]}
        >
          <Icon
            name="waveform"
            size={20}
            tintColor={colors.light.primary[500]}
          />
          <Text variant="caption">Audio</Text>
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { gap: 8, marginBottom: 12 },
  slider: {
    width: '100%',
    aspectRatio: ASPECT,
    borderRadius: 12,
    overflow: 'hidden',
  },
  page: { overflow: 'hidden' },
  center: { alignItems: 'center', justifyContent: 'center' },
  playButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  counter: {
    position: 'absolute',
    top: 10,
    right: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  counterText: {
    color: colors.light.neutral.white,
    fontSize: 12,
    fontWeight: '600',
  },
  dots: {
    position: 'absolute',
    bottom: 10,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 5,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  dotActive: { backgroundColor: colors.light.neutral.white },
  dotIdle: { backgroundColor: 'rgba(255,255,255,0.5)' },
  audioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
  },
})
