import { Platform } from 'react-native'
import { loadNotifee } from './firebase'

/**
 * Android notification channels. A channel's sound and importance cannot change after it
 * is created, so the ids carry a version. Bump the version if a sound or importance changes.
 */
export const CHANNEL = {
  callVoice: 'calls-voice-v1',
  callVideo: 'calls-video-v1',
  liveRing: 'live-ring-v1',
  live: 'live-v1',
  messages: 'messages-v1',
  general: 'general-v1',
} as const

let ready = false

/** Creates the Android channels once. iOS has no channels, so it does nothing there. */
export async function ensureChannels(): Promise<void> {
  if (ready || Platform.OS !== 'android') return
  const module = loadNotifee()
  if (!module) return
  const { default: notifee, AndroidImportance } = module
  await notifee.createChannels([
    {
      id: CHANNEL.callVoice,
      name: 'Voice calls',
      importance: AndroidImportance.HIGH,
      sound: 'ringtone_voice',
      vibration: true,
    },
    {
      id: CHANNEL.callVideo,
      name: 'Video calls',
      importance: AndroidImportance.HIGH,
      sound: 'ringtone_video',
      vibration: true,
    },
    {
      id: CHANNEL.liveRing,
      name: 'Live rooms and sessions',
      importance: AndroidImportance.HIGH,
      sound: 'ringtone_voice',
      vibration: true,
    },
    {
      id: CHANNEL.live,
      name: 'Live reminders',
      importance: AndroidImportance.DEFAULT,
    },
    {
      id: CHANNEL.messages,
      name: 'Messages',
      importance: AndroidImportance.DEFAULT,
    },
    {
      id: CHANNEL.general,
      name: 'General',
      importance: AndroidImportance.DEFAULT,
    },
  ])
  ready = true
}

export function channelFor(
  type: string | undefined,
  callKind?: string,
): string {
  if (type === 'call.incoming' || type === 'call.missed') {
    return callKind === 'video' ? CHANNEL.callVideo : CHANNEL.callVoice
  }
  if (type === 'live.incoming') return CHANNEL.liveRing
  if (type?.startsWith('live.')) return CHANNEL.live
  if (type === 'message') return CHANNEL.messages
  return CHANNEL.general
}
