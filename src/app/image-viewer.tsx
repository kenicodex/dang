import { File, Paths } from 'expo-file-system'
import { Image } from 'expo-image'
import * as MediaLibrary from 'expo-media-library'
import { router } from 'expo-router'
import { useState, type ComponentProps } from 'react'
import {
  Alert,
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Icon } from '@/components/ui/Icon'
import { Text } from '@/components/ui/Text'
import { useImageViewerStore } from '@/store/useImageViewerStore'
import { useUIStore } from '@/store/useUIStore'

/** Full-screen image page for chat and post images. Swipe between images, pinch to zoom. */
export default function ImageViewerScreen() {
  const urls = useImageViewerStore((s) => s.urls)
  const initialIndex = useImageViewerStore((s) => s.index)
  const actions = useImageViewerStore((s) => s.actions)
  const close = useImageViewerStore((s) => s.close)
  const showToast = useUIStore((s) => s.showToast)
  const [busy, setBusy] = useState(false)
  const { width, height } = useWindowDimensions()
  const [current, setCurrent] = useState(initialIndex)

  const leave = () => {
    close()
    router.back()
  }

  const currentUrl = urls?.[current]

  const shareCurrent = () => {
    if (!currentUrl) return
    Share.share(
      Platform.OS === 'ios' ? { url: currentUrl } : { message: currentUrl },
    )
  }

  const sendCurrent = () => {
    if (!currentUrl) return
    router.push({ pathname: '/(chat)/forward', params: { url: currentUrl } })
  }

  const downloadCurrent = async () => {
    if (!currentUrl || busy) return
    setBusy(true)
    try {
      const { granted } = await MediaLibrary.requestPermissionsAsync(true)
      if (!granted) {
        showToast('Allow photo access to save images', 'error')
        return
      }
      const file = await File.downloadFileAsync(currentUrl, Paths.cache)
      await MediaLibrary.saveToLibraryAsync(file.uri)
      showToast('Saved to your photos', 'success')
    } catch {
      showToast('Could not save the image', 'error')
    } finally {
      setBusy(false)
    }
  }

  const confirmDelete = () => {
    const onDelete = actions.onDelete
    if (!onDelete) return
    Alert.alert('Delete image?', 'This removes the message from the chat.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await onDelete(current)
            showToast('Image deleted', 'success')
            leave()
          } catch {
            showToast('Could not delete the image', 'error')
          }
        },
      },
    ])
  }

  return (
    <View style={styles.screen}>
      {urls && (
        <FlatList
          data={urls}
          keyExtractor={(url, i) => `${i}-${url}`}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={initialIndex}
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
          style={styles.iconButton}
          onPress={leave}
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
        <View style={styles.iconButton} />
      </SafeAreaView>

      <SafeAreaView edges={['bottom']} style={styles.bottomBar}>
        <ActionButton
          icon="square.and.arrow.up"
          label="Share"
          onPress={shareCurrent}
        />
        <ActionButton
          icon="arrow.down.to.line"
          label="Download"
          onPress={downloadCurrent}
          disabled={busy}
        />
        <ActionButton icon="paperplane" label="Send" onPress={sendCurrent} />
        {actions.onDelete && (
          <ActionButton icon="trash" label="Delete" onPress={confirmDelete} />
        )}
      </SafeAreaView>
    </View>
  )
}

function ActionButton({
  icon,
  label,
  onPress,
  disabled,
}: {
  icon: ComponentProps<typeof Icon>['name']
  label: string
  onPress: () => void
  disabled?: boolean
}) {
  return (
    <Pressable
      style={[styles.action, disabled && { opacity: 0.5 }]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Icon name={icon} size={20} tintColor="#FFFFFF" />
      <Text style={styles.actionLabel}>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#000000',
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
  iconButton: {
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
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    paddingVertical: 12,
  },
  action: {
    alignItems: 'center',
    gap: 4,
    minWidth: 72,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  actionLabel: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
})
