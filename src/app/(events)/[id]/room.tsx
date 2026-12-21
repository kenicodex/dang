import { useTheme } from '@/hooks/use-theme'
import {
  PageError,
  PageLoading,
  PageNotFound,
} from '@/components/ui/PageStates'
import { comingSoon } from '@/components/ui/comingSoon'
import { useEffect, useState } from 'react'
import { router, useLocalSearchParams } from 'expo-router'
import { Icon } from '@/components/ui/Icon'
import type { SymbolViewProps } from 'expo-symbols'
import {
  FlatList,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native'
import { DailyMediaView } from '@daily-co/react-native-daily-js'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Text } from '@/components/ui/Text'
import {
  useCreateJoinToken,
  useEvent,
  useRecordRecordingView,
} from '@/api/hooks'
import { ApiError } from '@/api/client'
import { useUIStore } from '@/store/useUIStore'
import { colors } from '@/theme/colors'
import type { EventParticipant } from '@/types/events'
import {
  eventStart,
  eventStartDate,
  eventStartTime,
} from '@/lib/events/eventView'
import { EventWaitingRoom } from '@/components/events/EventWaitingRoom'
import { initialsOf } from '@/lib/initials'
import { useEventCall, type CallSession } from '@/lib/eventCall'
import { useAuthStore } from '@/store/useAuthStore'
import { FloatingEmoji } from '@/components/live/FloatingEmoji'
import { Sheet } from '@/components/ui/Sheet'

type RoomState = 'waiting' | 'live' | 'ended'

export default function EventRoomScreen() {
  const theme = useTheme()
  const { id } = useLocalSearchParams<{ id: string }>()
  const eventsQuery = useEvent(id)
  const event = eventsQuery.data
  const [state, setState] = useState<RoomState>('waiting')
  // The Daily room and token from the join call. Set when the member joins.
  const [session, setSession] = useState<CallSession | null>(null)
  const joinTokenMutation = useCreateJoinToken()
  const recordViewMutation = useRecordRecordingView()
  const showToast = useUIStore((s) => s.showToast)

  if (eventsQuery.isPending) return <PageLoading />
  if (eventsQuery.isError) {
    return <PageError onRetry={() => eventsQuery.refetch()} />
  }
  if (!event) {
    return (
      <PageNotFound
        title="Event not found"
        description="This event may have been cancelled or removed."
        browseHref="/(events)"
        browseLabel="Browse events"
      />
    )
  }

  // No API endpoint yet for a live participant roster beyond event.participants.
  const participants = event.participants ?? []
  const host = participants.find((p) => p.isHost)
  const joinedCount = participants.length

  if (state === 'live') {
    return (
      <LiveRoom
        event={event}
        session={session}
        onLeave={() => setState('ended')}
      />
    )
  }

  if (state === 'ended') {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <View style={styles.topBarSimple}>
          <Pressable
            style={styles.circleButtonDark}
            onPress={() => router.back()}
          >
            <Icon
              name="chevron.left"
              size={18}
              tintColor={colors.light.neutral.white}
            />
          </Pressable>
        </View>

        <View style={styles.centerBody}>
          <View style={styles.iconCircle}>
            <Icon
              name="video.fill"
              size={30}
              tintColor={colors.light.primary[300]}
            />
          </View>
          <Text style={styles.endedTitle}>Session Ended</Text>
          <Text style={styles.mutedTitle}>{event.title}</Text>
          <Text style={styles.mutedSubtitle}>
            {eventStartDate(event)} · {eventStartTime(event)}
          </Text>

          <View style={styles.infoCard}>
            <Text style={styles.infoCardLabel}>Host</Text>
            <View style={styles.hostRow}>
              <View
                style={[
                  styles.hostAvatar,
                  { backgroundColor: host?.color ?? '#6660E0' },
                ]}
              >
                <Text style={styles.hostAvatarText}>
                  {host?.initials ?? ''}
                </Text>
              </View>
              <View>
                <Text style={styles.whiteBold}>{event.host ?? host?.name}</Text>
                <View style={styles.statusRow}>
                  <View style={styles.endedDot} />
                  <Text style={styles.endedText}>Ended</Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.infoCard}>
            <View style={styles.participantsHeaderRow}>
              <Text style={styles.infoCardLabel}>Participants</Text>
              <Text style={styles.infoCardValue}>{joinedCount} attended</Text>
            </View>
            <ParticipantAvatarRow participants={participants} />
          </View>
        </View>

        <View style={styles.endedFooter}>
          <RoomButton
            title="Watch Recording"
            onPress={() => {
              recordViewMutation.mutate(id)
              if (event.recordingUrl) {
                void Linking.openURL(event.recordingUrl).catch(() =>
                  showToast("Couldn't open the recording.", 'error'),
                )
              } else {
                showToast('The recording is not ready yet.', 'info')
              }
            }}
          />
          <RoomButton
            title="View Discussion"
            filled
            onPress={() => comingSoon('Discussions')}
          />
        </View>
      </SafeAreaView>
    )
  }

  const joinNow = () =>
    joinTokenMutation.mutate(id, {
      onSuccess: (res) => {
        setSession({
          roomUrl: res.roomUrl,
          token: res.token,
          isHost: !!res.isHost,
        })
        setState('live')
      },
      onError: (e) =>
        showToast(
          e instanceof ApiError ? e.message : "Couldn't join the livestream.",
          'error',
        ),
    })

  return (
    <EventWaitingRoom
      title={event.title}
      hostName={event.host ?? host?.name ?? 'Host'}
      dateLabel={`${eventStartDate(event)} · ${eventStartTime(event)}`}
      startsAt={eventStart(event)}
      participants={participants}
      joining={joinTokenMutation.isPending}
      onJoin={joinNow}
      onLeave={() => router.back()}
    />
  )
}

/** A plain pill button with its own colours. The shared Button paints its variant background over custom styles. */
function RoomButton({
  title,
  onPress,
  filled,
  disabled,
}: {
  title: string
  onPress: () => void
  filled?: boolean
  disabled?: boolean
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={[
        styles.roomButton,
        filled ? styles.roomButtonFilled : styles.roomButtonGhost,
        disabled && styles.roomButtonDisabled,
      ]}
    >
      <Text style={styles.roomButtonText}>{title}</Text>
    </Pressable>
  )
}

function ParticipantAvatarRow({
  participants,
}: {
  participants: EventParticipant[]
}) {
  const visible = participants.slice(0, 4)
  return (
    <View style={styles.avatarRow}>
      {visible.map((p, i) => (
        <View
          key={p.id}
          style={[
            styles.avatarWrap,
            i > 0 && styles.avatarOverlap,
            { backgroundColor: p.color },
          ]}
        >
          <Text style={styles.avatarInitials}>{p.initials}</Text>
        </View>
      ))}
      {participants.length > visible.length && (
        <View
          style={[
            styles.avatarWrap,
            styles.avatarOverlap,
            styles.avatarOverflow,
          ]}
        >
          <Text style={styles.avatarOverflowText}>
            +{participants.length - visible.length}
          </Text>
        </View>
      )}
    </View>
  )
}

const REACTIONS = ['👍', '❤️', '👏', '🎉']

/**
 * The live event room, joined to Daily. Mic, camera, hand, chat, reactions,
 * the people list and leaving all go through useEventCall.
 */
function LiveRoom({
  event,
  session,
  onLeave,
}: {
  event: { title: string }
  session: CallSession | null
  onLeave: () => void
}) {
  const theme = useTheme()
  const showToast = useUIStore((s) => s.showToast)
  // My name as the app knows it: shown to others and on my chat and reactions.
  const myName = useAuthStore((s) => {
    const u = s.user
    return u
      ? [u.firstName, u.lastName].filter(Boolean).join(' ') || undefined
      : undefined
  })
  const call = useEventCall(session, onLeave, myName)
  const [chatOpen, setChatOpen] = useState(false)
  const [peopleOpen, setPeopleOpen] = useState(false)
  const [draft, setDraft] = useState('')
  // Chat lines seen while the chat sheet was open. The rest are unread.
  const [seenChat, setSeenChat] = useState(0)
  const unread = chatOpen ? 0 : Math.max(0, call.chat.length - seenChat)
  const raisedCount = call.members.filter((m) => m.hand).length

  // Everything in the chat counts as read when the sheet opens or closes.
  const openChat = () => {
    setSeenChat(call.chat.length)
    setChatOpen(true)
  }
  const closeChat = () => {
    setSeenChat(call.chat.length)
    setChatOpen(false)
  }

  // Surfaces call errors (for example a dropped connection) as toasts.
  const { error, clearError } = call
  useEffect(() => {
    if (error) {
      showToast(error, 'error')
      clearError()
    }
  }, [error, clearError, showToast])

  // Shows a message from an action, if it failed.
  const report = (message: string | null) => {
    if (message) showToast(message, 'error')
  }

  const sendDraft = () => {
    const text = draft.trim()
    if (!text) return
    report(call.sendChat(text))
    setDraft('')
  }

  const leave = () => {
    call.leave()
    onLeave()
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.liveTopBar}>
        <Pressable style={styles.circleButtonDark} onPress={leave}>
          <Icon name="xmark" size={16} tintColor={colors.light.neutral.white} />
        </Pressable>
        <View style={styles.liveTopRight}>
          <Pressable
            style={styles.countPill}
            onPress={() => setPeopleOpen(true)}
          >
            <Icon
              name="person.2.fill"
              size={11}
              tintColor={colors.light.neutral.white}
            />
            <Text style={styles.countPillText}>{call.members.length}</Text>
          </Pressable>
          {raisedCount > 0 && (
            <View style={styles.countPill}>
              <Icon
                name="hand.raised.fill"
                size={11}
                tintColor={colors.light.neutral.white}
              />
              <Text style={styles.countPillText}>{raisedCount}</Text>
            </View>
          )}
          <View style={styles.livePill}>
            <View
              style={[styles.liveDot, { backgroundColor: theme.surface }]}
            />
            <Text style={styles.livePillText}>LIVE</Text>
          </View>
        </View>
      </View>

      <Text style={styles.liveTitle}>{event.title}</Text>

      {call.members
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
              <Text style={styles.tileNameText}>
                {m.isLocal ? 'You are' : `${m.name} is`} sharing
              </Text>
            </View>
          </View>
        ))}

      {/* flex: 1 gives the people grid the space between the title and the toolbar. */}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.grid}>
        {call.members.length === 0 ? (
          <Text style={styles.mutedSubtitle}>Connecting…</Text>
        ) : (
          call.members.map((m) => (
            <View key={m.id} style={styles.tile}>
              {m.hand && (
                <View style={styles.handBadge}>
                  <Icon name="hand.raised.fill" size={13} tintColor="#111827" />
                </View>
              )}
              {m.videoTrack ? (
                <DailyMediaView
                  videoTrack={m.videoTrack}
                  audioTrack={null}
                  mirror={m.isLocal}
                  objectFit="cover"
                  style={StyleSheet.absoluteFill}
                />
              ) : (
                <View style={[StyleSheet.absoluteFill, styles.tileFallback]}>
                  <Text style={styles.tileInitials}>{initialsOf(m.name)}</Text>
                </View>
              )}
              <View style={styles.tileNameBadge}>
                <Text style={styles.tileNameText} numberOfLines={1}>
                  {m.name}
                  {m.isOwner ? ' · Host' : ''}
                  {m.hand ? ' ✋' : ''}
                </Text>
              </View>
              {m.muted && (
                <View style={styles.tileMicBadge}>
                  <Icon
                    name="mic.slash.fill"
                    size={11}
                    tintColor={theme.danger}
                  />
                </View>
              )}
            </View>
          ))
        )}
      </ScrollView>

      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {call.floaters.map((f) => (
          <FloatingEmoji
            key={f.key}
            emoji={f.emoji}
            left={f.left}
            onDone={() => call.removeFloater(f.key)}
          />
        ))}
      </View>

      <View style={styles.toolbar}>
        <ToolbarButton
          icon={call.micOn ? 'mic.fill' : 'mic.slash.fill'}
          label={call.micOn ? 'Mute' : 'Unmute'}
          active={!call.micOn}
          onPress={() => void call.toggleMic().then(report)}
        />
        <ToolbarButton
          icon={call.cameraOn ? 'video.fill' : 'video.slash.fill'}
          label="Camera"
          active={!call.cameraOn}
          onPress={() => report(call.toggleCamera())}
        />
        <ToolbarButton
          icon="hand.raised.fill"
          label="Hand"
          active={call.handRaised}
          onPress={() => void call.toggleHand().then(report)}
        />
        <ToolbarButton
          icon="bubble.left.fill"
          label="Chat"
          badge={unread}
          onPress={openChat}
        />
        <ToolbarButton
          icon="display"
          label="Share screen"
          active={call.members.some((m) => m.isLocal && m.screenTrack)}
          onPress={() => report(call.toggleScreenShare())}
        />
        <ToolbarButton
          icon="person.2.fill"
          label="People"
          onPress={() => setPeopleOpen(true)}
        />
        <ToolbarButton
          icon="phone.down.fill"
          label="Leave"
          danger
          onPress={leave}
        />
      </View>

      <Sheet visible={chatOpen} onClose={closeChat} title="Live chat">
        <FlatList
          data={call.chat}
          keyExtractor={(item) => item.id}
          // Capped so the reactions row and the input below always fit in the sheet.
          style={{ maxHeight: 260 }}
          ListEmptyComponent={
            <Text style={[styles.sheetMuted, { color: theme.textSoft }]}>
              No messages yet
            </Text>
          }
          renderItem={({ item }) => (
            <View style={{ paddingVertical: 6 }}>
              <Text style={[styles.sheetBold, { color: theme.text }]}>
                {item.mine ? 'You' : item.name}
              </Text>
              <Text style={[styles.sheetText, { color: theme.text }]}>
                {item.text}
              </Text>
            </View>
          )}
        />
        <View style={{ flexDirection: 'row', gap: 12, paddingVertical: 6 }}>
          {REACTIONS.map((emoji) => (
            <Pressable
              key={emoji}
              onPress={() => report(call.sendReaction(emoji))}
              accessibilityRole="button"
              accessibilityLabel={`Send ${emoji} reaction`}
            >
              <Text style={{ fontSize: 22 }}>{emoji}</Text>
            </Pressable>
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Say something"
            placeholderTextColor={theme.textSoft}
            onSubmitEditing={sendDraft}
            style={{
              flex: 1,
              color: theme.text,
              borderWidth: 1,
              borderColor: theme.border,
              backgroundColor: theme.backgroundElement,
              borderRadius: 12,
              paddingHorizontal: 12,
              paddingVertical: 10,
            }}
          />
          <Pressable onPress={sendDraft} disabled={!draft.trim()}>
            <Text style={[styles.sheetBold, { color: theme.text }]}>Send</Text>
          </Pressable>
        </View>
      </Sheet>

      <Sheet
        visible={peopleOpen}
        onClose={() => setPeopleOpen(false)}
        title={`People · ${call.members.length}`}
      >
        {call.members.map((m) => (
          <View
            key={m.id}
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingVertical: 8,
            }}
          >
            <Text style={[styles.sheetBold, { color: theme.text }]}>
              {m.name}
              {m.isOwner ? ' · Host' : ''}
              {m.hand ? ' ✋' : ''}
            </Text>
            {session?.isHost && !m.isLocal && !m.muted && (
              <Pressable onPress={() => report(call.muteMember(m.id))}>
                <Text style={[styles.sheetText, { color: theme.text }]}>
                  Mute
                </Text>
              </Pressable>
            )}
          </View>
        ))}
      </Sheet>
    </SafeAreaView>
  )
}

function ToolbarButton({
  icon,
  label,
  active,
  danger,
  badge,
  onPress,
}: {
  icon: SymbolViewProps['name']
  label: string
  active?: boolean
  danger?: boolean
  /** A count shown on the corner, for example unread chat messages. */
  badge?: number
  onPress?: () => void
}) {
  return (
    <Pressable
      style={styles.toolbarButton}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <View
        style={[
          styles.toolbarIconWrap,
          danger && styles.toolbarIconDanger,
          active && !danger && styles.toolbarIconActive,
        ]}
      >
        <Icon name={icon} size={17} tintColor={colors.light.neutral.white} />
        {!!badge && badge > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge > 9 ? '9+' : badge}</Text>
          </View>
        )}
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0B0B14',
  },
  whiteText: {
    color: colors.light.neutral.white,
  },
  topBarSimple: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  circleButtonDark: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(139,127,214,0.18)',
    borderWidth: 1.5,
    borderColor: 'rgba(139,127,214,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  whiteTitle: {
    color: colors.light.neutral.white,
    marginBottom: 6,
  },
  mutedTitle: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    marginBottom: 2,
  },
  mutedSubtitle: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 13,
    marginBottom: 28,
  },
  infoCard: {
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
  },
  infoCardLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.5)',
    marginBottom: 10,
  },
  infoCardValue: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.6)',
  },
  hostRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  whiteBold: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.light.neutral.white,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 3,
  },
  liveDotSmall: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#34D399',
  },
  liveNowText: {
    fontSize: 12,
    color: '#34D399',
  },
  endedTitle: {
    color: colors.light.neutral.white,
    fontSize: 24,
    fontWeight: '600',
    marginBottom: 6,
    textAlign: 'center',
  },
  hostAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hostAvatarText: {
    color: colors.light.neutral.white,
    fontSize: 13,
    fontWeight: '700',
  },
  endedDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#F87171',
  },
  endedText: {
    fontSize: 12,
    color: '#F87171',
  },
  participantsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  avatarRow: {
    flexDirection: 'row',
  },
  avatarWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#0B0B14',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarOverlap: {
    marginLeft: -10,
  },
  avatarInitials: {
    fontSize: 11,
    lineHeight: 14,
    textAlign: 'center',
    includeFontPadding: false,
    fontWeight: '700',
    color: colors.light.neutral.white,
  },
  avatarOverflow: {
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  avatarOverflowText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.light.neutral.white,
  },
  footer: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  endedFooter: {
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  leaveButton: {
    flex: 1,
    borderRadius: 999,
  },
  joinButton: {
    flex: 1,
    borderRadius: 999,
    backgroundColor: colors.light.primary[500],
  },
  liveTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    marginBottom: 12,
  },
  liveTopRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  countPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  countPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.light.neutral.white,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#EF4444',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  livePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.light.neutral.white,
  },
  liveTitle: {
    fontSize: 17,
    fontWeight: '500',
    color: colors.light.neutral.white,
    paddingHorizontal: 20,
    marginBottom: 14,
  },
  grid: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    gap: 8,
  },
  screenShare: {
    height: 220,
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#000000',
  },
  roomButton: {
    flex: 1,
    height: 52,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roomButtonFilled: {
    backgroundColor: colors.light.primary[500],
  },
  roomButtonGhost: {
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  roomButtonDisabled: {
    opacity: 0.6,
  },
  roomButtonText: {
    color: colors.light.neutral.white,
    fontSize: 16,
    fontWeight: '700',
  },
  sheetBold: {
    fontSize: 14,
    fontWeight: '700',
  },
  sheetText: {
    fontSize: 15,
  },
  sheetMuted: {
    fontSize: 13,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.light.neutral.white,
  },
  handBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FBBF24',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tile: {
    width: '48%',
    height: 180,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#1A1A24',
  },
  tileBig: {
    width: '100%',
    aspectRatio: 1.6,
  },
  tileFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileInitials: {
    fontSize: 28,
    lineHeight: 34,
    textAlign: 'center',
    includeFontPadding: false,
    fontWeight: '800',
    color: colors.light.neutral.white,
  },
  tileNameBadge: {
    position: 'absolute',
    left: 8,
    bottom: 8,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  tileNameText: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.light.neutral.white,
  },
  tileMicBadge: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 12,
    paddingVertical: 14,
  },
  toolbarButton: {
    alignItems: 'center',
  },
  toolbarIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolbarIconActive: {
    backgroundColor: 'rgba(239,68,68,0.25)',
  },
  toolbarIconDanger: {
    backgroundColor: '#EF4444',
  },
})
