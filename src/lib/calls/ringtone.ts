import {
  createAudioPlayer,
  setAudioModeAsync,
  type AudioPlayer,
} from 'expo-audio'

/** Ringtones bundled in assets/sounds. Placeholder tones until the real files are added. */
const RINGTONES = {
  audio: require('../../../assets/sounds/ringtone_voice.wav'),
  video: require('../../../assets/sounds/ringtone_video.wav'),
} as const

let player: AudioPlayer | null = null

/** Loops the ringtone for an incoming call until stopRingtone is called. */
export async function startRingtone(kind: 'audio' | 'video'): Promise<void> {
  stopRingtone()
  // Ring even when the phone is on silent, the way a call should.
  await setAudioModeAsync({
    playsInSilentMode: true,
    interruptionMode: 'doNotMix',
  }).catch(() => undefined)
  player = createAudioPlayer(RINGTONES[kind])
  player.loop = true
  player.play()
}

export function stopRingtone(): void {
  if (!player) return
  player.pause()
  player.remove()
  player = null
}
