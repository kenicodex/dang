import { Image } from 'expo-image'
import { useMemo, useRef, useState } from 'react'
import {
  Animated,
  FlatList,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Icon } from '@/components/ui/Icon'
import { Text } from '@/components/ui/Text'
import { useImageViewerStore } from '@/store/useImageViewerStore'
import { AppModal } from '@/components/ui/AppModal'

/** Drag distance (px) past which a release closes the viewer. */
const DISMISS_DISTANCE = 120
/** Release speed (px/ms) past which a flick closes the viewer. */
const DISMISS_VELOCITY = 0.8

/**
 * Mounted once at the app root. Shows the images set in useImageViewerStore
 * full screen, swipeable, with pinch to zoom. Swipe down to close.
 */
export function ImageViewerHost() {
  const urls = useImageViewerStore((s) => s.urls)
  const index = useImageViewerStore((s) => s.index)
  const close = useImageViewerStore((s) => s.close)
  const { width, height } = useWindowDimensions()
  const listRef = useRef<FlatList<string>>(null)
  const [current, setCurrent] = useState(index)

  // Drag state. `zoomed` stops the drag from fighting with pinch zoom.
  const [translateY] = useState(() => new Animated.Value(0))
  const [drag] = useState(() => ({ zoomed: false }))
  const backdropOpacity = translateY.interpolate({
    inputRange: [0, height / 2],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  })

  const panResponder = useMemo(() => {
    const snapBack = () =>
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
      }).start()
    const dismiss = () =>
      Animated.timing(translateY, {
        toValue: height,
        duration: 200,
        useNativeDriver: true,
      }).start(() => {
        translateY.setValue(0)
        close()
      })

    return PanResponder.create({
      // Capture so a drag wins over the page's zoom ScrollView, but only for a clear downward move.
      onMoveShouldSetPanResponderCapture: (_, g) =>
        !drag.zoomed && g.dy > 12 && Math.abs(g.dy) > Math.abs(g.dx) * 1.5,
      onPanResponderMove: (_, g) => translateY.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_, g) =>
        g.dy > DISMISS_DISTANCE || g.vy > DISMISS_VELOCITY
          ? dismiss()
          : snapBack(),
      onPanResponderTerminate: snapBack,
    })
  }, [close, drag, height, translateY])

  return (
    <AppModal
      visible={!!urls}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={close}
      onShow={() => {
        translateY.setValue(0)
        setCurrent(index)
        listRef.current?.scrollToIndex({ index, animated: false })
      }}
    >
      <View style={styles.screen}>
        {/* Fades out as the image is dragged down, so the app shows through. */}
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            styles.backdrop,
            { opacity: backdropOpacity },
          ]}
        />
        <Animated.View
          style={[styles.root, { transform: [{ translateY }] }]}
          {...panResponder.panHandlers}
        >
          {urls && (
            <FlatList
              ref={listRef}
              data={urls}
              keyExtractor={(url, i) => `${i}-${url}`}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              initialScrollIndex={index}
              getItemLayout={(_, i) => ({
                length: width,
                offset: width * i,
                index: i,
              })}
              onMomentumScrollEnd={(e) =>
                setCurrent(Math.round(e.nativeEvent.contentOffset.x / width))
              }
              renderItem={({ item }) => (
                <ScrollView
                  style={{ width, height }}
                  contentContainerStyle={styles.zoomContent}
                  maximumZoomScale={4}
                  minimumZoomScale={1}
                  showsHorizontalScrollIndicator={false}
                  showsVerticalScrollIndicator={false}
                  centerContent
                  bouncesZoom
                  onScroll={(e) => {
                    drag.zoomed = e.nativeEvent.zoomScale > 1.01
                  }}
                  scrollEventThrottle={16}
                >
                  <Image
                    source={{ uri: item }}
                    style={{ width, height }}
                    contentFit="contain"
                  />
                </ScrollView>
              )}
            />
          )}

          <SafeAreaView
            edges={['top']}
            style={styles.topBar}
            pointerEvents="box-none"
          >
            <Pressable
              style={styles.closeButton}
              onPress={close}
              accessibilityRole="button"
              accessibilityLabel="Close image"
              hitSlop={12}
            >
              <Icon name="xmark" size={16} tintColor="#FFFFFF" />
            </Pressable>
            {!!urls && urls.length > 1 && (
              <Text style={styles.counter}>
                {current + 1}/{urls.length}
              </Text>
            )}
          </SafeAreaView>
        </Animated.View>
      </View>
    </AppModal>
  )
}

/** Opens the viewer. Pass every image in the set so the user can swipe between them. */
export const openImageViewer = (urls: string[], index = 0) =>
  useImageViewerStore.getState().open(urls, index)

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  backdrop: {
    backgroundColor: '#000000',
  },
  root: {
    flex: 1,
    // Android modals can draw under the status bar, so pad by its height there.
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 0,
  },
  zoomContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  counter: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
})
