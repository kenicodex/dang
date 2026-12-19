import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
} from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, useRouter } from 'expo-router'
import type {
  DailyCall,
  DailyParticipant,
} from '@daily-co/react-native-daily-js'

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
import { comingSoon } from '@/components/ui/comingSoon'
import { initialsOf } from '@/lib/initials'
import { loadDaily } from '@/lib/daily'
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

type Role = 'Host' | 'Speaker' | 'Listener'
type Filter = 'all' | 'speakers' | 'listeners'

interface RoomMember {
  id: string
  name: string
  role: Role
  muted: boolean
  isLocal: boolean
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
  return {
    id: p.session_id,
    name: p.user_name?.trim() || 'Member',
    role: roleOf(p),
    muted: !p.audio,
    isLocal: !!p.local,
  }
}

export default function LiveRoomScreen() {
  const router = useRouter()
  const { id, eventId } = useLocalSearchParams<{
    id: string
    eventId: string
  }>()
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

  const callRef = useRef<DailyCall | null>(null)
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
          audioSource: session.isHost,
          videoSource: false,
        })
        callRef.current = call

        const sync = () => {
          const all = Object.values(call.participants())
          setMembers(all.map(toRoomMember))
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
        call.on('error', () =>
          showToast('The live room dropped. Try joining again.', 'error'),
        )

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
  const toggleMic = () => {
    const next = !micOn
    setMicOn(next)
    void callRef.current?.setLocalAudio(next)
  }

  // Once I am a speaker, my raised hand no longer counts.
  const raisedHand = handRaised && local?.role !== 'Speaker'

  const toggleHand = () => {
    if (!id || !eventId) return
    const next = !raisedHand
    setHandRaised(next)
    const options = {
      onError: (err: unknown) => {
        setHandRaised(!next)
        showToast(
          err instanceof ApiError ? err.message : 'Could not update your hand.',
          'error',
        )
      },
    }
    if (next) raiseHand.mutate({ id, eventId }, options)
    else lowerHand.mutate({ id, eventId }, options)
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

      <ScrollView contentContainerStyle={styles.grid}>
        {connecting && members.length === 0 ? (
          <Text style={styles.status}>Connecting…</Text>
        ) : (
          members.map((m) => (
            <View key={m.id} style={styles.tile}>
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
                <Icon
                  name={m.muted ? 'mic.slash.fill' : 'mic.fill'}
                  size={12}
                  tintColor={m.muted ? ROOM.live : '#22C55E'}
                />
              </View>
              <Text style={styles.tileName} numberOfLines={1}>
                {m.name}
              </Text>
              <Text style={styles.tileRole}>{m.role}</Text>
            </View>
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
        <ControlButton
          icon="message"
          label="Chat"
          onPress={() => comingSoon('Live room chat')}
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
    fontWeight: '600',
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
    fontWeight: '600',
    maxWidth: '100%',
  },
  tileRole: {
    color: ROOM.muted,
    fontSize: 11,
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
    fontWeight: '600',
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
