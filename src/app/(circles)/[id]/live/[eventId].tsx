import { useTheme } from '@/hooks/use-theme'
import { followLiveRoom } from '@/realtime/socket'
import {
  DailyMediaView,
  type DailyCall,
  type DailyParticipant,
} from '@daily-co/react-native-daily-js'
import { useLocalSearchParams, useRouter } from 'expo-router'
import {
  getRecordingPermissionsAsync,
  requestRecordingPermissionsAsync,
} from 'expo-audio'
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
} from 'react'
import {
  Animated,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { ApiError } from '@/api/client'
import {
  useEndLiveRoomMutation,
  useInviteSpeakerMutation,
  useJoinMeetingMutation,
  useLowerHandMutation,
  useMoveSpeakerToListenerMutation,
  useRaiseHandMutation,
  useRaisedHands,
  useSpace,
  useSpaceMeetings,
  useSpaceMembers,
} from '@/api/hooks/spaces.hooks'
import {
  spaceMemberKey,
  spaceMemberUserId,
  spaceMemberView,
} from '@/api/services/spaces.service'
import { isSpaceModerator } from '@/components/community/spaceRoles'
import { Avatar } from '@/components/ui/Avatar'
import { Icon } from '@/components/ui/Icon'
import { Sheet } from '@/components/ui/Sheet'
import { Text } from '@/components/ui/Text'
import { loadDaily } from '@/lib/daily'
import { initialsOf } from '@/lib/initials'
import { useAuthStore, useUIStore } from '@/store'

// The live room is a dark stage, so it uses fixed colours rather than the app theme.
const ROOM = {
  bg: '#0E0F17',
  tile: '#1B1D29',
  text: '#FFFFFF',
  muted: '#9EA2B5',
  ring: '#7C6CF0',
  live: '#EF4444',
  chip: '#FFFFFF',
}

let messageSeq = 0
/**
 * Unique id for a chat line. Every device counts from 0, so a plain counter collides
 * across members; the random part keeps ids unique room-wide (they are list keys).
 */
const nextMessageId = () =>
  `${Date.now()}-${messageSeq++}-${Math.random().toString(36).slice(2, 8)}`

type Role = 'Host' | 'Speaker' | 'Listener'
type Filter = 'all' | 'speakers' | 'listeners'

type VideoTrack = ComponentProps<typeof DailyMediaView>['videoTrack']

interface RoomMember {
  id: string
  name: string
  role: Role
  muted: boolean
  isLocal: boolean
  /** Camera is on and its track is ready to show. */
  videoTrack: VideoTrack
  /** Screen share is on and its track is ready to show. */
  screenTrack: VideoTrack
}

interface ChatLine {
  id: string
  name: string
  text: string
  mine: boolean
}

// Daily reports each track as { state, persistentTrack }. 'playable' means it is flowing.
type DailyTrackFields = {
  tracks?: {
    video?: { state?: string; persistentTrack?: VideoTrack }
    screenVideo?: { state?: string; persistentTrack?: VideoTrack }
  }
}

// Daily exposes a room owner and per-participant send permissions. The owner is the host,
// and anyone allowed to send audio is a speaker. Everyone else listens.
type DailyRoleFields = {
  owner?: boolean
  permissions?: { canSend?: unknown }
}

function roleOf(p: DailyParticipant): Role {
  const fields = p as unknown as DailyRoleFields
  if (fields.owner) return 'Host'
  const canSend = fields.permissions?.canSend
  const canSpeak =
    canSend === true ||
    (!!canSend &&
      typeof (canSend as { has?: unknown }).has === 'function' &&
      (canSend as Set<string>).has('audio'))
  return canSpeak ? 'Speaker' : 'Listener'
}

function toRoomMember(p: DailyParticipant): RoomMember {
  const tracks = (p as unknown as DailyTrackFields).tracks
  const camera = tracks?.video
  const screen = tracks?.screenVideo
  return {
    id: p.session_id,
    name: p.user_name?.trim() || 'Member',
    role: roleOf(p),
    muted: !p.audio,
    isLocal: !!p.local,
    videoTrack:
      camera?.state === 'playable' ? (camera.persistentTrack ?? null) : null,
    screenTrack:
      screen?.state === 'playable' ? (screen.persistentTrack ?? null) : null,
  }
}

/**
 * Turns an app-message payload into a chat line, or null if it is not chat.
 * Two shapes arrive: ours ({ type: 'chat', id, name, text }) and the one other
 * clients send ({ event: 'chat-msg', message, name, date, room }).
 */
function parseChatLine(raw: unknown, fromId?: string): ChatLine | null {
  if (!raw || typeof raw !== 'object') return null
  const d = raw as Record<string, unknown>
  let text: unknown
  let id: unknown
  if (d.type === 'chat') {
    text = d.text
    id = d.id
  } else if (d.kind === 'chat') {
    // { kind: 'chat', id, text, authorName, sentAt, audience }
    text = d.text
    id = d.id
    if (typeof d.authorName === 'string') d.name = d.authorName
  } else if (d.event === 'chat-msg') {
    text = d.message
    id = `${fromId ?? 'anon'}-${String(d.date ?? Date.now())}`
  } else {
    return null
  }
  if (typeof text !== 'string' || !text.trim()) return null
  const name = typeof d.name === 'string' && d.name.trim() ? d.name : 'Member'
  return {
    id: typeof id === 'string' && id ? id : `${Date.now()}-${Math.random()}`,
    name,
    text,
    mine: false,
  }
}

/** One emoji that drifts up the screen and fades out, then reports it is done. */
function FloatingEmoji({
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

export default function LiveRoomScreen() {
  const theme = useTheme()
  const router = useRouter()
  const { id, eventId } = useLocalSearchParams<{
    id: string
    eventId: string
  }>()
  // Follow this live room's realtime updates while the screen is open.
  useEffect(() => {
    if (!eventId) return
    return followLiveRoom(eventId)
  }, [eventId])
  const showToast = useUIStore((s) => s.showToast)

  const { data: meetings = [] } = useSpaceMeetings(id ?? '')
  const meeting = useMemo(
    () => meetings.find((m) => m.id === eventId),
    [meetings, eventId],
  ) as
    | {
        title?: string
        host?: { displayName?: string } | null
      }
    | undefined

  const joinMeeting = useJoinMeetingMutation()
  const raiseHand = useRaiseHandMutation()
  const lowerHand = useLowerHandMutation()
  const endLiveRoom = useEndLiveRoomMutation()
  const inviteSpeaker = useInviteSpeakerMutation()
  const moveSpeaker = useMoveSpeakerToListenerMutation()
  const myUserId = useAuthStore((s) => s.user?.id)
  const { data: space } = useSpace(id ?? '')
  const { data: spaceMembers = [] } = useSpaceMembers(id ?? '')

  const [isHost, setIsHost] = useState(false)
  const [members, setMembers] = useState<RoomMember[]>([])
  const [micOn, setMicOn] = useState(false)
  const [handRaised, setHandRaised] = useState(false)
  const [filter, setFilter] = useState<Filter>('all')
  const [peopleOpen, setPeopleOpen] = useState(false)
  const [ended, setEnded] = useState(false)
  const [connecting, setConnecting] = useState(true)
  const [chatOpen, setChatOpen] = useState(false)
  // The member whose video is expanded on my screen. Null shows the normal grid.
  const [spotlightId, setSpotlightId] = useState<string | null>(null)
  const [facing, setFacing] = useState<'user' | 'environment'>('user')
  const [chat, setChat] = useState<ChatLine[]>([])
  const [draft, setDraft] = useState('')
  // Reactions drifting up the screen. Each removes itself when its animation ends.
  const [floaters, setFloaters] = useState<
    { key: string; emoji: string; left: `${number}%` }[]
  >([])
  const addFloater = (emoji: string) =>
    setFloaters((prev) => [
      ...prev.slice(-19),
      {
        key: `${Date.now()}-${Math.random()}`,
        emoji,
        left: `${10 + Math.round(Math.random() * 70)}%` as const,
      },
    ])
  const removeFloater = (key: string) =>
    setFloaters((prev) => prev.filter((f) => f.key !== key))
  // Session ids of members whose hand is up. Shared with everyone over the call.
  const [raisedIds, setRaisedIds] = useState<Set<string>>(() => new Set())

  // Updates my own tile right away; Daily's participant event can lag behind.
  const setLocalMuted = (muted: boolean) =>
    setMembers((prev) => prev.map((m) => (m.isLocal ? { ...m, muted } : m)))

  const callRef = useRef<DailyCall | null>(null)
  // Read inside Daily event handlers, which are set up once per visit.
  const canSpeakRef = useRef(false)
  const leavingRef = useRef(false)
  const attempted = useRef(false)

  const local = members.find((m) => m.isLocal)
  const canSpeak = isHost || local?.role === 'Speaker' || local?.role === 'Host'
  // Hosts and space moderators can see and act on raised hands.
  const canManage = isHost || isSpaceModerator(space, spaceMembers, myUserId)
  const { data: rawHands = [] } = useRaisedHands(
    id ?? '',
    eventId ?? '',
    canManage,
  )

  // Names for the hands and speakers lists come from the space members.
  const nameFor = (userId: string) => {
    const member = spaceMembers.find(
      (m) => spaceMemberUserId(m) === userId || spaceMemberKey(m) === userId,
    )
    return member ? spaceMemberView(member).displayName : 'Member'
  }

  const hands = rawHands.map((hand) => {
    const userId = String(
      hand.userId ??
        (hand.user as { id?: string } | undefined)?.id ??
        hand.memberId,
    )
    return { userId, name: nameFor(userId), raisedAt: hand.raisedAt }
  })

  const inviteToSpeak = (userId: string, name: string) => {
    if (!id || !eventId) return
    inviteSpeaker.mutate(
      { id, eventId, userId },
      {
        onSuccess: () =>
          showToast(
            `${name} is invited. They can rejoin the room to speak.`,
            'success',
          ),
        onError: (err) =>
          showToast(
            err instanceof ApiError ? err.message : 'Could not invite them.',
            'error',
          ),
      },
    )
  }

  const stepDownToListener = (userId: string) => {
    if (!id || !eventId) return
    moveSpeaker.mutate(
      { id, eventId, userId },
      {
        onSuccess: () => showToast('You are a listener now.', 'success'),
        onError: (err) =>
          showToast(
            err instanceof ApiError ? err.message : 'Could not change role.',
            'error',
          ),
      },
    )
  }

  // Join once: the server returns the Daily room and whether I'm the host.
  useEffect(() => {
    if (!id || !eventId || attempted.current) return
    attempted.current = true
    let cancelled = false

    const begin = async () => {
      try {
        const session = await joinMeeting.mutateAsync({ id, eventId })
        if (cancelled) return
        setIsHost(session.isHost)

        const Daily = loadDaily()?.default
        if (!Daily) {
          showToast(
            'Live rooms need the latest version of the app. Please update Dang.',
            'error',
          )
          setConnecting(false)
          return
        }

        const call = Daily.createCallObject({
          // Always true: Daily refuses to unmute a call created with audioSource false,
          // so a listener invited to speak could never turn the mic on. Listeners still
          // join muted (startAudioOff below), and Daily only sends audio for speakers.
          audioSource: true,
          // The camera is available to turn on; it starts off (see startVideoOff below).
          videoSource: true,
        })
        callRef.current = call

        const sync = () => {
          const all = Object.values(call.participants())
          setMembers(all.map(toRoomMember))
          // Hands are shared through each participant's userData (Daily's hand-raising pattern).
          setRaisedIds(
            new Set(
              all
                .filter(
                  (p) =>
                    (p.userData as { handRaised?: boolean } | undefined)
                      ?.handRaised,
                )
                .map((p) => p.session_id),
            ),
          )
          const me = all.find((p) => p.local)
          if (me) {
            setMicOn(!!me.audio)
            canSpeakRef.current = session.isHost || roleOf(me) !== 'Listener'
          }
        }
        call.on('joined-meeting', () => {
          sync()
          setConnecting(false)
        })
        call.on('participant-joined', sync)
        call.on('participant-updated', sync)
        call.on('participant-left', sync)
        call.on('left-meeting', () => {
          // The room closed for everyone (the host ended it), not because I left.
          if (!leavingRef.current) setEnded(true)
        })
        // In-room chat travels over the call itself, so every member sees it live.
        call.on('app-message', (event: { data?: unknown; fromId?: string }) => {
          const data = event.data as
            | {
                type?: string
                id?: string
                name?: string
                text?: string
                raised?: boolean
                target?: string
                muted?: boolean
              }
            | undefined
          if (data?.type === 'mute' && data.target) {
            const me = callRef.current?.participants().local?.session_id
            if (data.target === me) {
              if (data.muted) {
                void callRef.current?.setLocalAudio(false)
                setMicOn(false)
                setLocalMuted(true)
                showToast('The host muted you.', 'info')
              } else if (canSpeakRef.current) {
                void callRef.current?.setLocalAudio(true)
                setMicOn(true)
                setLocalMuted(false)
                showToast(
                  'The host asked you to unmute. Your mic is on.',
                  'info',
                )
              } else {
                showToast(
                  'The host asked you to unmute. Ask to speak first.',
                  'info',
                )
              }
            }
            return
          }
          // Reactions float over the screen; they are not added to the chat.
          const reaction = event.data as
            { kind?: string; emoji?: unknown } | undefined
          if (reaction?.kind === 'reaction') {
            if (typeof reaction.emoji === 'string') addFloater(reaction.emoji)
            return
          }
          const line = parseChatLine(event.data, event.fromId)
          if (!line) return
          setChat((prev) => [...prev, line])
        })
        call.on('error', (e: { errorMsg?: string }) => {
          showToast(
            e?.errorMsg || 'The live room dropped. Try joining again.',
            'error',
          )
        })

        await call.join({
          url: session.roomUrl,
          token: session.token,
          startVideoOff: true,
          startAudioOff: !session.isHost,
        })
      } catch (err) {
        if (cancelled) return
        setConnecting(false)
        showToast(
          err instanceof ApiError
            ? err.message
            : "Couldn't join this live room.",
          'error',
        )
      }
    }
    void begin()

    return () => {
      cancelled = true
      leavingRef.current = true
      void callRef.current?.destroy().catch(() => undefined)
      callRef.current = null
    }
    // Joining happens once per screen visit; the mutation object is stable enough for this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, eventId])

  // Speakers and the host control their mic. Listeners raise a hand instead.
  // Unmuting needs microphone permission first. Muting never does.
  const toggleMic = async () => {
    const call = callRef.current
    if (!call) return
    const next = !micOn
    if (next) {
      let perm = await getRecordingPermissionsAsync()
      if (!perm.granted) {
        if (perm.canAskAgain) perm = await requestRecordingPermissionsAsync()
        if (!perm.granted) {
          showToast(
            'Microphone access is off. Allow it in Settings to speak.',
            'error',
          )
          return
        }
      }
    }
    // Daily is the source of truth: read the state back after toggling.
    call.setLocalAudio(next)
    const on = call.localAudio()
    setMicOn(on)
    setLocalMuted(!on)
  }

  const local0 = members.find((m) => m.isLocal)

  const toggleCamera = () => {
    const next = !local0?.videoTrack
    try {
      callRef.current?.setLocalVideo(next)
    } catch {
      showToast('Could not change your camera.', 'error')
    }
  }

  // Flips between the front and back camera. Daily reports which one is now active.
  const switchCamera = async () => {
    if (!callRef.current) return
    try {
      const result = await callRef.current.cycleCamera()
      const next = result?.device?.facingMode
      if (next) setFacing(next)
    } catch {
      showToast('Could not switch your camera.', 'error')
    }
  }

  // Same app-message shape as chat, with kind 'reaction' and the emoji in text.
  const sendReaction = (emoji: string) => {
    const call = callRef.current
    if (!call) {
      showToast('You are not connected to the room yet.', 'error')
      return
    }
    const name = local0?.name ?? 'You'
    const id = nextMessageId()
    call.sendAppMessage(
      {
        kind: 'reaction',
        id,
        emoji,
        authorName: name,
        sentAt: new Date().toLocaleTimeString([], {
          hour: 'numeric',
          minute: '2-digit',
        }),
        audience: 'everyone',
      },
      '*',
    )
    addFloater(emoji)
  }

  const sendChat = () => {
    const text = draft.trim()
    if (!text) return
    if (!callRef.current) {
      showToast('You are not connected to the room yet.', 'error')
      return
    }
    const name = local0?.name ?? 'You'
    // Same shape the web app sends and listens for: { kind: 'chat', id, text, authorName, sentAt, audience }.
    const id = nextMessageId()
    const message = {
      kind: 'chat',
      id,
      text,
      authorName: name,
      sentAt: new Date().toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      }),
      audience: 'everyone',
    }
    const call = callRef.current
    call.sendAppMessage(message, '*')
    // Daily does not echo a sender's own message back, so add it here.
    setChat((prev) => [...prev, { id: message.id, name, text, mine: true }])
    setDraft('')
  }

  // Once I am a speaker, my raised hand no longer counts.
  const raisedHand = handRaised && local?.role !== 'Speaker'

  const toggleHand = () => {
    if (!id || !eventId) return
    // Toggle from the real hand state, not raisedHand: that one hides the hand once
    // you are a speaker, which made the button send a raise instead of a drop.
    const next = !handRaised
    const action = next ? 'raise' : 'drop'
    // The server decides first. Only after it accepts do the room and my button change,
    // so a rejected request (e.g. 403) never shows the hand to anyone.
    const options = {
      onSuccess: () => {
        setHandRaised(next)
        // Daily shares this through my userData; everyone gets participant-updated.
        const payload = { handRaised: next }
        void callRef.current?.setUserData(payload).catch((err: unknown) => {
          showToast('Could not update your hand.', 'error')
        })
      },
      onError: (err: unknown) => {
        showToast(
          err instanceof ApiError ? err.message : 'Could not update your hand.',
          'error',
        )
      },
    }
    if (next) raiseHand.mutate({ id, eventId }, options)
    else lowerHand.mutate({ id, eventId }, options)
  }

  // Hosts and moderators can mute a speaker: Daily applies it for the room.
  // Unmuting someone else is not allowed by Daily, so the member turns their own
  // mic back on when they get the message.
  const setMemberAudio = (member: RoomMember, on: boolean) => {
    if (!callRef.current) return
    if (!on) {
      try {
        callRef.current.updateParticipant(member.id, { setAudio: false })
      } catch (err) {
        showToast('Could not mute them.', 'error')
        return
      }
    }
    callRef.current.sendAppMessage(
      { type: 'mute', target: member.id, muted: !on },
      '*',
    )
    showToast(
      on ? `Asked ${member.name} to unmute.` : `${member.name} muted.`,
      'info',
    )
  }

  // Leaving only disconnects from Daily. The room goes on for everyone else.
  const leave = () => {
    leavingRef.current = true
    void callRef.current?.leave().catch(() => undefined)
    router.back()
  }

  // Host only: closes the room for everyone.
  const endForEveryone = () => {
    if (!id || !eventId) return
    endLiveRoom.mutate(
      { id, eventId },
      {
        onSuccess: () => {
          leavingRef.current = true
          void callRef.current?.leave().catch(() => undefined)
          router.back()
        },
        onError: (err) =>
          showToast(
            err instanceof ApiError ? err.message : "Couldn't end the room.",
            'error',
          ),
      },
    )
  }

  // The expanded member is shown on the stage, so they are left out of the grid.
  const spotlight = members.find((m) => m.id === spotlightId) ?? null
  const gridMembers = members.filter((m) => m.id !== spotlight?.id)

  const visible = members.filter((m) => {
    if (filter === 'speakers') return m.role !== 'Listener'
    if (filter === 'listeners') return m.role === 'Listener'
    return true
  })

  const title = meeting?.title ?? 'Live room'
  const hostName = meeting?.host?.displayName ?? 'Host'

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable
          style={styles.roundButton}
          onPress={leave}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Leave room"
        >
          <Icon name="xmark" size={16} tintColor={ROOM.text} />
        </Pressable>
        <View style={styles.topRight}>
          <Pressable
            style={[
              styles.roundButton,
              raisedHand && { backgroundColor: '#FBBF24' },
            ]}
            onPress={toggleHand}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={raisedHand ? 'Lower hand' : 'Raise hand'}
          >
            <Icon
              name="hand.raised.fill"
              size={16}
              tintColor={raisedHand ? '#111827' : ROOM.text}
            />
            {raisedIds.size > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{raisedIds.size}</Text>
              </View>
            )}
          </Pressable>
          <Pressable
            style={styles.roundButton}
            onPress={() => setChatOpen(true)}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel="Open chat"
          >
            <Icon name="message" size={16} tintColor={ROOM.text} />
          </Pressable>
          <View style={styles.countPill}>
            <Icon name="person.2" size={12} tintColor={ROOM.text} />
            <Text style={styles.countText}>{members.length}</Text>
          </View>
          <View style={styles.livePill}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>LIVE</Text>
          </View>
        </View>
      </View>

      <Text style={styles.roomTitle}>{title}</Text>
      <View style={styles.hostRow}>
        <Avatar initials={initialsOf(hostName)} size="xs" />
        <Text style={styles.hostText}>Hosted by {hostName}</Text>
      </View>

      {members
        .filter((m) => m.screenTrack)
        .map((m) => (
          <View key={`screen-${m.id}`} style={styles.screenShare}>
            <DailyMediaView
              videoTrack={m.screenTrack}
              audioTrack={null}
              objectFit="contain"
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.tileNameBadge}>
              <Text style={styles.tileNameText}>{m.name} is sharing</Text>
            </View>
          </View>
        ))}

      {spotlight && (
        <Pressable
          style={styles.stage}
          onPress={() => setSpotlightId(null)}
          accessibilityRole="button"
          accessibilityLabel={`Shrink ${spotlight.name}'s video`}
        >
          {spotlight.videoTrack ? (
            <DailyMediaView
              videoTrack={spotlight.videoTrack}
              audioTrack={null}
              mirror={spotlight.isLocal && facing === 'user'}
              objectFit="cover"
              style={StyleSheet.absoluteFill}
            />
          ) : (
            <View style={styles.stageEmpty}>
              <Avatar initials={initialsOf(spotlight.name)} size="lg" />
            </View>
          )}
          {canManage && !spotlight.isLocal && spotlight.role !== 'Listener' && (
            <Pressable
              style={styles.stageMute}
              onPress={(e) => {
                e.stopPropagation()
                setMemberAudio(spotlight, spotlight.muted)
              }}
              accessibilityRole="button"
              accessibilityLabel={spotlight.muted ? 'Unmute' : 'Mute'}
            >
              <Icon
                name={spotlight.muted ? 'mic.fill' : 'mic.slash.fill'}
                size={16}
                tintColor={ROOM.text}
              />
            </Pressable>
          )}
          <View style={styles.tileNameBadge}>
            {raisedIds.has(spotlight.id) && (
              <Icon name="hand.raised.fill" size={12} tintColor="#FBBF24" />
            )}
            <Text style={styles.tileNameText}>
              {spotlight.name} ·{' '}
              {raisedIds.has(spotlight.id) ? 'Hand raised' : spotlight.role}
            </Text>
          </View>
        </Pressable>
      )}

      <ScrollView contentContainerStyle={styles.grid}>
        {connecting && members.length === 0 ? (
          <Text style={styles.status}>Connecting…</Text>
        ) : (
          gridMembers.map((m) => (
            <Pressable
              key={m.id}
              style={styles.tile}
              onPress={() => setSpotlightId(m.id)}
              accessibilityRole="button"
              accessibilityLabel={`Expand ${m.name}'s video`}
            >
              {m.videoTrack && (
                <DailyMediaView
                  videoTrack={m.videoTrack}
                  audioTrack={null}
                  mirror={m.isLocal && facing === 'user'}
                  objectFit="cover"
                  style={StyleSheet.absoluteFill}
                />
              )}
              <View style={styles.tileTop}>
                <View
                  style={[
                    styles.avatarRing,
                    m.role === 'Host' || m.role === 'Speaker'
                      ? { borderColor: ROOM.ring }
                      : null,
                  ]}
                >
                  <Avatar initials={initialsOf(m.name)} size="md" />
                </View>
                <View style={styles.tileIcons}>
                  {raisedIds.has(m.id) && (
                    <Icon
                      name="hand.raised.fill"
                      size={12}
                      tintColor="#FBBF24"
                    />
                  )}
                  <Icon
                    name={m.muted ? 'mic.slash.fill' : 'mic.fill'}
                    size={12}
                    tintColor={m.muted ? ROOM.live : '#22C55E'}
                  />
                </View>
              </View>
              <Text style={styles.tileName} numberOfLines={1}>
                {m.name}
              </Text>
              <Text style={styles.tileRole}>
                {raisedIds.has(m.id) ? 'Hand raised' : m.role}
              </Text>
            </Pressable>
          ))
        )}
      </ScrollView>

      <View style={styles.controls}>
        {canSpeak ? (
          <ControlButton
            icon={micOn ? 'mic.fill' : 'mic.slash.fill'}
            label={micOn ? 'Mute' : 'Unmute'}
            tint={micOn ? ROOM.text : ROOM.live}
            onPress={toggleMic}
          />
        ) : (
          <ControlButton
            icon="hand.raised.fill"
            label={raisedHand ? 'Hand up' : 'Request'}
            tint={raisedHand ? '#FBBF24' : ROOM.text}
            onPress={toggleHand}
          />
        )}
        {canSpeak && (
          <>
            <ControlButton
              icon={local0?.videoTrack ? 'video.fill' : 'video.slash.fill'}
              label={local0?.videoTrack ? 'Camera off' : 'Camera'}
              tint={local0?.videoTrack ? ROOM.text : ROOM.live}
              onPress={toggleCamera}
            />
            <ControlButton
              icon="camera"
              label={facing === 'user' ? 'Back cam' : 'Front cam'}
              onPress={switchCamera}
            />
          </>
        )}
        <ControlButton
          icon="message"
          label="Chat"
          onPress={() => setChatOpen(true)}
        />
        <ControlButton
          icon="person.2"
          label="People"
          onPress={() => setPeopleOpen(true)}
        />
        {isHost ? (
          <ControlButton
            icon="phone.down.fill"
            label="End"
            tint={ROOM.text}
            background={ROOM.live}
            onPress={endForEveryone}
          />
        ) : (
          <ControlButton
            icon="phone.down.fill"
            label="Leave"
            tint={ROOM.text}
            background={ROOM.live}
            onPress={leave}
          />
        )}
      </View>

      {ended && (
        <View style={styles.endedOverlay}>
          <Text style={styles.endedTitle}>This live room has ended</Text>
          <Text style={styles.endedBody}>
            Thanks for joining the conversation
          </Text>
          <Pressable
            style={styles.endedButton}
            onPress={() => router.back()}
            accessibilityRole="button"
          >
            <Text style={styles.endedButtonText}>Back to space</Text>
          </Pressable>
        </View>
      )}

      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {floaters.map((f) => (
          <FloatingEmoji
            key={f.key}
            emoji={f.emoji}
            left={f.left}
            onDone={() => removeFloater(f.key)}
          />
        ))}
      </View>

      <Sheet
        visible={chatOpen}
        onClose={() => setChatOpen(false)}
        title="Live chat"
      >
        <FlatList
          data={chat}
          keyExtractor={(item) => item.id}
          style={styles.chatList}
          ListEmptyComponent={
            <Text style={styles.personRole}>No messages yet</Text>
          }
          renderItem={({ item }) => (
            <View style={styles.chatLine}>
              <Text style={styles.personName}>
                {item.mine ? 'You' : item.name}
              </Text>
              <Text style={[styles.chatText, { color: theme.text }]}>
                {item.text}
              </Text>
            </View>
          )}
        />
        <View style={{ flexDirection: 'row', gap: 12, paddingVertical: 6 }}>
          {['👍', '❤️', '👏', '🎉'].map((emoji) => (
            <Pressable
              key={emoji}
              onPress={() => sendReaction(emoji)}
              accessibilityRole="button"
              accessibilityLabel={`Send ${emoji} reaction`}
            >
              <Text style={{ fontSize: 22 }}>{emoji}</Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.chatInputRow}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Say something"
            placeholderTextColor={theme.textSoft}
            style={[
              styles.chatInput,
              { backgroundColor: theme.surfaceAlt, color: theme.text },
            ]}
            onSubmitEditing={sendChat}
            returnKeyType="send"
            maxLength={300}
          />
          <Pressable
            onPress={sendChat}
            disabled={!draft.trim()}
            style={[styles.chatSend, !draft.trim() && styles.chatSendOff]}
            accessibilityRole="button"
            accessibilityLabel="Send message"
          >
            <Text style={styles.chatSendText}>Send</Text>
          </Pressable>
        </View>
      </Sheet>

      <Sheet
        visible={peopleOpen}
        onClose={() => setPeopleOpen(false)}
        title="Participants"
      >
        <View style={styles.chips}>
          {(
            [
              ['all', 'All'],
              ['speakers', 'Speakers'],
              ['listeners', 'Listeners'],
            ] as const
          ).map(([value, label]) => (
            <Pressable
              key={value}
              style={[styles.chip, filter === value && styles.chipOn]}
              onPress={() => setFilter(value)}
            >
              <Text
                style={[styles.chipText, filter === value && styles.chipTextOn]}
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
        <ScrollView style={styles.peopleList}>
          {canManage && (
            <View style={styles.handsBlock}>
              <Text style={styles.sectionLabel}>
                Raised hands ({hands.length})
              </Text>
              {hands.length === 0 ? (
                <Text style={styles.personRole}>No raised hands</Text>
              ) : (
                hands.map((hand) => (
                  <View key={hand.userId} style={styles.personRow}>
                    <View style={styles.personText}>
                      <Text style={styles.personName}>{hand.name}</Text>
                      <Text style={styles.personRole}>Wants to speak</Text>
                    </View>
                    <Pressable
                      style={styles.inviteChip}
                      onPress={() => inviteToSpeak(hand.userId, hand.name)}
                      disabled={inviteSpeaker.isPending}
                      accessibilityRole="button"
                    >
                      <Text style={styles.inviteChipText}>Invite to speak</Text>
                    </Pressable>
                  </View>
                ))
              )}
              <View style={styles.divider} />
            </View>
          )}

          {visible.map((m) => (
            <View key={m.id} style={styles.personRow}>
              <Avatar initials={initialsOf(m.name)} size="sm" />
              <View style={styles.personText}>
                <Text style={styles.personName}>{m.name}</Text>
                <Text style={styles.personRole}>{m.role}</Text>
              </View>
              {canManage && !m.isLocal && m.role !== 'Listener' ? (
                <Pressable
                  style={styles.inviteChip}
                  onPress={() => setMemberAudio(m, m.muted)}
                  accessibilityRole="button"
                >
                  <Text style={styles.inviteChipText}>
                    {m.muted ? 'Unmute' : 'Mute'}
                  </Text>
                </Pressable>
              ) : null}
              {m.isLocal && !isHost && m.role === 'Speaker' && myUserId ? (
                <Pressable
                  style={styles.inviteChip}
                  onPress={() => stepDownToListener(myUserId)}
                  disabled={moveSpeaker.isPending}
                  accessibilityRole="button"
                >
                  <Text style={styles.inviteChipText}>Step down</Text>
                </Pressable>
              ) : null}
              {raisedIds.has(m.id) && (
                <Icon name="hand.raised.fill" size={14} tintColor="#FBBF24" />
              )}
              <Icon
                name={m.muted ? 'mic.slash.fill' : 'mic.fill'}
                size={14}
                tintColor={m.muted ? ROOM.live : '#22C55E'}
              />
            </View>
          ))}
        </ScrollView>
      </Sheet>
    </SafeAreaView>
  )
}

type IconName = ComponentProps<typeof Icon>['name']

function ControlButton({
  icon,
  label,
  tint,
  background,
  onPress,
}: {
  icon: IconName
  label: string
  tint?: string
  background?: string
  onPress: () => void
}) {
  return (
    <Pressable
      style={styles.control}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <View
        style={[
          styles.controlCircle,
          background ? { backgroundColor: background } : null,
        ]}
      >
        <Icon name={icon} size={18} tintColor={tint ?? ROOM.text} />
      </View>
      <Text style={styles.controlLabel}>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: ROOM.bg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: ROOM.live,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: ROOM.text,
    fontSize: 10,
    fontWeight: '700',
  },
  roundButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: ROOM.tile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topRight: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  countPill: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    backgroundColor: ROOM.tile,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  countText: {
    color: ROOM.text,
    fontSize: 12,
    fontWeight: '600',
  },
  livePill: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    backgroundColor: ROOM.live,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: ROOM.text,
  },
  liveText: {
    color: ROOM.text,
    fontSize: 12,
    fontWeight: '700',
  },
  roomTitle: {
    color: ROOM.text,
    fontSize: 22,
    fontWeight: '500',
    paddingHorizontal: 16,
    marginTop: 8,
  },
  hostRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    marginTop: 8,
    marginBottom: 12,
  },
  hostText: {
    color: ROOM.muted,
    fontSize: 14,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 120,
  },
  status: {
    color: ROOM.muted,
    fontSize: 14,
    paddingTop: 24,
    width: '100%',
    textAlign: 'center',
  },
  tile: {
    width: '31%',
    backgroundColor: ROOM.tile,
    borderRadius: 14,
    padding: 10,
    alignItems: 'center',
    gap: 6,
  },
  tileTop: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  avatarRing: {
    borderWidth: 2,
    borderColor: 'transparent',
    borderRadius: 999,
    padding: 2,
  },
  tileName: {
    color: ROOM.text,
    fontSize: 13,
    fontWeight: '500',
    maxWidth: '100%',
  },
  tileRole: {
    color: ROOM.muted,
    fontSize: 11,
  },
  tileIcons: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  controls: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: 'rgba(27,29,41,0.94)',
    borderRadius: 24,
    paddingVertical: 10,
  },
  control: {
    alignItems: 'center',
    gap: 4,
  },
  controlCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: ROOM.tile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlLabel: {
    color: ROOM.muted,
    fontSize: 11,
  },
  endedOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(14,15,23,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 8,
  },
  endedTitle: {
    color: ROOM.text,
    fontSize: 18,
    fontWeight: '500',
    textAlign: 'center',
  },
  endedBody: {
    color: ROOM.muted,
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 16,
  },
  endedButton: {
    backgroundColor: '#6366F1',
    paddingHorizontal: 40,
    paddingVertical: 14,
    borderRadius: 999,
  },
  endedButtonText: {
    color: ROOM.text,
    fontSize: 16,
    fontWeight: '600',
  },
  chips: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#F3F4F6',
  },
  chipOn: {
    backgroundColor: '#6366F1',
  },
  chipText: {
    fontSize: 14,
    color: '#111827',
    fontWeight: '500',
  },
  chipTextOn: {
    color: ROOM.text,
  },
  peopleList: {
    maxHeight: 420,
  },
  personRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  personText: {
    flex: 1,
  },
  personName: {
    fontSize: 15,
    fontWeight: '500',
  },
  personRole: {
    fontSize: 12,
    color: '#6B7280',
  },
  stage: {
    height: 300,
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#000000',
  },
  stageMute: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageEmpty: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ROOM.tile,
  },
  tileNameBadge: {
    position: 'absolute',
    left: 8,
    bottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  tileNameText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  screenShare: {
    height: 220,
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#000000',
  },
  chatList: {
    maxHeight: 320,
    marginBottom: 12,
  },
  chatLine: {
    paddingVertical: 6,
    gap: 2,
  },
  chatText: {
    fontSize: 14,
  },
  chatInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  chatInput: {
    flex: 1,
    height: 42,
    borderRadius: 21,
    paddingHorizontal: 14,
    fontSize: 14,
  },
  chatSend: {
    height: 42,
    paddingHorizontal: 16,
    borderRadius: 21,
    backgroundColor: '#7C6CF0',
    justifyContent: 'center',
  },
  chatSendOff: {
    opacity: 0.4,
  },
  chatSendText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  handsBlock: {
    gap: 4,
    marginBottom: 8,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#D1D5DB',
    marginVertical: 8,
  },
  inviteChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#EEF2FF',
  },
  inviteChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4338CA',
  },
})
