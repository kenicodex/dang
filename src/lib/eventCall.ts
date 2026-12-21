import { useEffect, useRef, useState, type ComponentProps } from 'react'
import {
  getRecordingPermissionsAsync,
  requestRecordingPermissionsAsync,
} from 'expo-audio'
import type {
  DailyCall,
  DailyMediaView,
  DailyParticipant,
} from '@daily-co/react-native-daily-js'

import { loadDaily } from '@/lib/daily'

export interface CallSession {
  roomUrl: string
  token: string
  isHost: boolean
}

type VideoTrack = ComponentProps<typeof DailyMediaView>['videoTrack']

export interface CallMember {
  id: string
  name: string
  muted: boolean
  isLocal: boolean
  isOwner: boolean
  /** Hand is up, shared through the participant's userData. */
  hand: boolean
  /** Camera is on and its track is ready to show. */
  videoTrack: VideoTrack
  /** Screen share is on and its track is ready to show. */
  screenTrack: VideoTrack
}

export interface CallChatLine {
  id: string
  name: string
  text: string
  mine: boolean
}

export interface CallFloater {
  key: string
  emoji: string
  left: `${number}%`
}

type DailyFields = {
  owner?: boolean
  userData?: unknown
  tracks?: {
    video?: { state?: string; persistentTrack?: VideoTrack }
    screenVideo?: { state?: string; persistentTrack?: VideoTrack }
  }
}

const handOf = (p: DailyParticipant) =>
  !!(p.userData as { handRaised?: boolean } | undefined)?.handRaised

function toMember(p: DailyParticipant): CallMember {
  const fields = p as unknown as DailyFields
  const camera = fields.tracks?.video
  const screen = fields.tracks?.screenVideo
  return {
    id: p.session_id,
    name: p.user_name?.trim() || 'Member',
    muted: !p.audio,
    isLocal: !!p.local,
    isOwner: !!fields.owner,
    hand: handOf(p),
    videoTrack:
      camera?.state === 'playable' ? (camera.persistentTrack ?? null) : null,
    screenTrack:
      screen?.state === 'playable' ? (screen.persistentTrack ?? null) : null,
  }
}

const nowTime = () =>
  new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })

/**
 * Chat arrives in three shapes: { kind: 'chat', id, text, authorName },
 * { type: 'chat', id, text, name }, and { event: 'chat-msg', message, name, date }.
 */
export function parseChatLine(
  raw: unknown,
  fromId?: string,
): CallChatLine | null {
  if (!raw || typeof raw !== 'object') return null
  const d = raw as Record<string, unknown>
  let text: unknown
  let id: unknown
  let name: unknown = d.name
  if (d.type === 'chat' || d.kind === 'chat') {
    text = d.text
    id = d.id
    if (typeof d.authorName === 'string') name = d.authorName
  } else if (d.event === 'chat-msg') {
    text = d.message
    id = `${fromId ?? 'anon'}-${String(d.date ?? Date.now())}`
  } else {
    return null
  }
  if (typeof text !== 'string' || !text.trim()) return null
  return {
    id: typeof id === 'string' && id ? id : `${Date.now()}-${Math.random()}`,
    name: typeof name === 'string' && name.trim() ? name : 'Member',
    text,
    mine: false,
  }
}

// Unique across devices: every phone would otherwise count from 0.
let messageSeq = 0
const DAILY_MISSING_MESSAGE =
  'Live rooms need the latest version of the app. Please update Dang.'

const nextId = () =>
  `${Date.now()}-${messageSeq++}-${Math.random().toString(36).slice(2, 8)}`

const makeFloater = (emoji: string): CallFloater => ({
  key: nextId(),
  emoji,
  left: `${10 + Math.round(Math.random() * 70)}%`,
})

/**
 * Joins an event's Daily room and exposes everything the events room needs:
 * members, mic, camera, hand raise, chat, reactions and leaving.
 */
export function useEventCall(
  session: CallSession | null,
  onEnded: () => void,
  /** The signed-in user's name, shown to others and on my chat and reactions. */
  userName?: string,
) {
  const [joined, setJoined] = useState(false)
  const [members, setMembers] = useState<CallMember[]>([])
  const [micOn, setMicOn] = useState(false)
  const [cameraOn, setCameraOn] = useState(false)
  const [handRaised, setHandRaised] = useState(false)
  const [chat, setChat] = useState<CallChatLine[]>([])
  const [floaters, setFloaters] = useState<CallFloater[]>([])
  // Known before any call starts, so it is the initial error rather than an effect's setState.
  const [error, setError] = useState<string | null>(() =>
    loadDaily()?.default ? null : DAILY_MISSING_MESSAGE,
  )

  const callRef = useRef<DailyCall | null>(null)
  const endedRef = useRef(onEnded)
  const leavingRef = useRef(false)
  const myNameRef = useRef(userName)

  useEffect(() => {
    endedRef.current = onEnded
    myNameRef.current = userName
  })

  const roomUrl = session?.roomUrl
  const token = session?.token
  const isHost = session?.isHost ?? false

  useEffect(() => {
    if (!roomUrl || !token) return
    const Daily = loadDaily()?.default
    if (!Daily) return
    leavingRef.current = false
    // Audio is always set up so an invited speaker can unmute (Daily blocks it otherwise).
    const call = Daily.createCallObject({
      audioSource: true,
      videoSource: true,
    })
    callRef.current = call

    const sync = () => {
      const all = Object.values(call.participants())
      setMembers(all.map(toMember))
      const me = all.find((p) => p.local)
      if (me) {
        setMicOn(!!me.audio)
        setCameraOn(!!me.video)
        setHandRaised(handOf(me))
      }
    }
    call.on('joined-meeting', () => {
      sync()
      setJoined(true)
    })
    call.on('participant-joined', sync)
    call.on('participant-updated', sync)
    call.on('participant-left', sync)
    call.on('left-meeting', () => {
      // The room closed for everyone, not because I left.
      if (!leavingRef.current) endedRef.current()
    })
    call.on('error', (e: { errorMsg?: string }) => {
      setError(e?.errorMsg || 'The call dropped. Try joining again.')
    })
    call.on('app-message', (event: { data?: unknown; fromId?: string }) => {
      const raw = event.data as { kind?: string; emoji?: unknown } | undefined
      if (raw?.kind === 'reaction') {
        if (typeof raw.emoji === 'string') {
          setFloaters((prev) => [
            ...prev.slice(-19),
            makeFloater(raw.emoji as string),
          ])
        }
        return
      }
      const line = parseChatLine(event.data, event.fromId)
      if (line) setChat((prev) => [...prev, line])
    })

    call
      .join({
        url: roomUrl,
        token,
        userName: myNameRef.current,
        startVideoOff: true,
        startAudioOff: !isHost,
      })
      .catch((err: unknown) => {
        setError("Couldn't join this event's live room.")
      })

    return () => {
      leavingRef.current = true
      callRef.current = null
      void call.destroy().catch(() => undefined)
    }
    // A new room or token means a new call; isHost is fixed for a session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomUrl, token])

  /** Returns an error message for the UI, or null when the mic changed. */
  const toggleMic = async (): Promise<string | null> => {
    const call = callRef.current
    if (!call) return 'You are not connected to the room yet.'
    const next = !micOn
    if (next) {
      let perm = await getRecordingPermissionsAsync()
      if (!perm.granted) {
        if (perm.canAskAgain) perm = await requestRecordingPermissionsAsync()
        if (!perm.granted) {
          return 'Microphone access is off. Allow it in Settings to speak.'
        }
      }
    }
    call.setLocalAudio(next)
    setMicOn(call.localAudio())
    return null
  }

  const toggleCamera = (): string | null => {
    const call = callRef.current
    if (!call) return 'You are not connected to the room yet.'
    try {
      call.setLocalVideo(!cameraOn)
      setCameraOn(call.localVideo())
      return null
    } catch {
      return 'Could not change your camera.'
    }
  }

  const toggleHand = async (): Promise<string | null> => {
    const call = callRef.current
    if (!call) return 'You are not connected to the room yet.'
    const next = !handRaised
    try {
      await call.setUserData({ handRaised: next })
      setHandRaised(next)
      return null
    } catch {
      return 'Could not update your hand.'
    }
  }

  const sendChat = (text: string) => {
    const call = callRef.current
    if (!call) return 'You are not connected to the room yet.'
    const name = myNameRef.current ?? 'You'
    const id = nextId()
    call.sendAppMessage(
      {
        kind: 'chat',
        id,
        text,
        authorName: name,
        sentAt: nowTime(),
        audience: 'everyone',
      },
      '*',
    )
    setChat((prev) => [...prev, { id, name, text, mine: true }])
    return null
  }

  const sendReaction = (emoji: string) => {
    const call = callRef.current
    if (!call) return 'You are not connected to the room yet.'
    const name = myNameRef.current ?? 'You'
    call.sendAppMessage(
      {
        kind: 'reaction',
        id: nextId(),
        emoji,
        authorName: name,
        sentAt: nowTime(),
        audience: 'everyone',
      },
      '*',
    )
    setFloaters((prev) => [...prev.slice(-19), makeFloater(emoji)])
    return null
  }

  /** Host only: Daily applies the mute for the room. Members unmute themselves. */
  const muteMember = (id: string): string | null => {
    const call = callRef.current
    if (!call) return 'You are not connected to the room yet.'
    try {
      call.updateParticipant(id, { setAudio: false })
      return null
    } catch {
      return 'Could not mute them.'
    }
  }

  /**
   * Starts or stops sharing my screen. On iOS this needs the native build with the
   * broadcast extension (enableScreenShare in app.config.ts); Expo Go cannot share.
   */
  const toggleScreenShare = (): string | null => {
    const call = callRef.current
    if (!call) return 'You are not connected to the room yet.'
    const sharing = members.some((m) => m.isLocal && m.screenTrack)
    try {
      if (sharing) call.stopScreenShare()
      else call.startScreenShare()
      return null
    } catch {
      return 'Could not start screen sharing on this device.'
    }
  }

  const removeFloater = (key: string) =>
    setFloaters((prev) => prev.filter((f) => f.key !== key))

  const leave = () => {
    leavingRef.current = true
    void callRef.current?.leave().catch(() => undefined)
  }

  return {
    joined,
    members,
    micOn,
    cameraOn,
    handRaised,
    chat,
    floaters,
    error,
    clearError: () => setError(null),
    toggleMic,
    toggleCamera,
    toggleHand,
    sendChat,
    sendReaction,
    muteMember,
    removeFloater,
    toggleScreenShare,
    leave,
  }
}
