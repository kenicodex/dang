import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio'
import { Pressable, StyleSheet, View } from 'react-native'

import { Icon } from '@/components/ui/Icon'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'
import { formatVoiceDuration } from '@/lib/chat/useVoiceRecorder'

/** A voice note: play/pause with elapsed and total time. */
export function AudioBubble({ url, fromMe }: { url: string; fromMe: boolean }) {
  const theme = useTheme()
  const player = useAudioPlayer({ uri: url })
  const status = useAudioPlayerStatus(player)
  const tint = fromMe ? '#FFFFFF' : theme.text

  const toggle = () => {
    if (status.playing) {
      player.pause()
    } else {
      if (status.didJustFinish) void player.seekTo(0)
      player.play()
    }
  }

  return (
    <View
      style={[
        styles.bubble,
        fromMe
          ? { backgroundColor: theme.brand }
          : { backgroundColor: theme.surface },
      ]}
    >
      <Pressable
        onPress={toggle}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={
          status.playing ? 'Pause voice note' : 'Play voice note'
        }
      >
        <Icon
          name={status.playing ? 'pause.fill' : 'play.fill'}
          size={20}
          tintColor={tint}
        />
      </Pressable>
      <Text style={[styles.time, { color: tint }]}>
        {formatVoiceDuration(status.currentTime * 1000)} /{' '}
        {formatVoiceDuration(status.duration * 1000)}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  bubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    minWidth: 180,
  },
  time: { fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] },
})
