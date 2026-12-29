import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio'

/** Records a voice note. start() asks for microphone access the first time. */
export function useVoiceRecorder() {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY)
  const state = useAudioRecorderState(recorder, 250)

  const start = async (): Promise<'started' | 'denied'> => {
    const permission = await requestRecordingPermissionsAsync()
    if (!permission.granted) return 'denied'
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true })
    await recorder.prepareToRecordAsync()
    recorder.record()
    return 'started'
  }

  /** Stops recording and returns the file, or null if nothing was captured. */
  const stop = async (): Promise<string | null> => {
    if (!state.isRecording) return null
    await recorder.stop()
    await setAudioModeAsync({ allowsRecording: false })
    return recorder.uri ?? null
  }

  return {
    isRecording: state.isRecording,
    durationMs: state.durationMillis,
    start,
    stop,
  }
}

/** Formats milliseconds as m:ss for the recording timer. */
export function formatVoiceDuration(ms: number): string {
  const total = Math.floor(ms / 1000)
  const m = Math.floor(total / 60)
  const s = String(total % 60).padStart(2, '0')
  return `${m}:${s}`
}
