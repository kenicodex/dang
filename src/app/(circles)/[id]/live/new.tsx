import { TextInput } from '@/components/ui/AppText'
import { useMemo, useState, type ComponentProps, type ReactNode } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, useRouter } from 'expo-router'

import { ApiError } from '@/api/client'
import {
  useSpace,
  useSpaceMembers,
  useStartLiveRoomMutation,
} from '@/api/hooks/spaces.hooks'
import { isSpaceModerator } from '@/components/community/spaceRoles'
import { useAuthStore } from '@/store/useAuthStore'
import {
  OptionSheet,
  SpeakerPickerSheet,
  type OptionItem,
  type Speaker,
} from '@/components/community/LiveRoomSheets'
import { Avatar } from '@/components/ui/Avatar'
import { Icon } from '@/components/ui/Icon'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'
import { initialsOf } from '@/lib/initials'
import { useUIStore } from '@/store'
import { colors } from '@/theme/colors'

type StartMode = 'now' | 'schedule'

const TITLE_MAX = 120
const DATE_DAYS = 60

function pad(n: number) {
  return String(n).padStart(2, '0')
}

function dateOptions(): OptionItem<string>[] {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Array.from({ length: DATE_DAYS }, (_, i) => {
    const d = new Date(today)
    d.setDate(today.getDate() + i)
    const value = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
    return {
      value,
      label: `${pad(d.getMonth() + 1)}/${pad(d.getDate())}/${d.getFullYear()}`,
    }
  })
}

const TIME_OPTIONS: OptionItem<string>[] = Array.from(
  { length: 48 },
  (_, i) => {
    const value = `${pad(Math.floor(i / 2))}:${i % 2 === 0 ? '00' : '30'}`
    return { value, label: value }
  },
)

function defaultDate() {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Only moderators and owners can start live rooms; members get a notice instead. */
export default function CreateLiveRoomScreen() {
  const theme = useTheme()
  const router = useRouter()
  const { id } = useLocalSearchParams<{ id: string }>()
  const currentUserId = useAuthStore((s) => s.user?.id)
  const { data: space, isPending: spacePending } = useSpace(id ?? '')
  const { data: members = [], isPending: membersPending } = useSpaceMembers(
    id ?? '',
  )

  if (spacePending || membersPending) return null

  if (!space || !isSpaceModerator(space, members, currentUserId)) {
    return (
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: theme.bgAlt }]}
        edges={['top', 'bottom']}
      >
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Close"
          >
            <Icon name="xmark" size={16} tintColor={theme.text} />
          </Pressable>
        </View>
        <View style={styles.noAccess}>
          <Text variant="h3">Only moderators can start a live room</Text>
          <Text style={{ color: theme.textMuted, textAlign: 'center' }}>
            Ask a moderator of this space to start one.
          </Text>
        </View>
      </SafeAreaView>
    )
  }

  return <CreateLiveRoomForm />
}

function CreateLiveRoomForm() {
  const theme = useTheme()
  const router = useRouter()
  const { id } = useLocalSearchParams<{ id: string }>()
  const showToast = useUIStore((s) => s.showToast)
  const { mutateAsync: startLiveRoom, isPending } = useStartLiveRoomMutation()

  const dates = useMemo(() => dateOptions(), [])
  // Captured once, so render stays pure while still rejecting times already past.
  const [openedAt] = useState(() => Date.now())
  const [title, setTitle] = useState('')
  const [mode, setMode] = useState<StartMode>('now')
  const [date, setDate] = useState(defaultDate)
  const [time, setTime] = useState('19:00')
  const [speakers, setSpeakers] = useState<Speaker[]>([])
  const [speakerSheet, setSpeakerSheet] = useState(false)
  const [dateSheet, setDateSheet] = useState(false)
  const [timeSheet, setTimeSheet] = useState(false)

  const trimmed = title.trim()
  const scheduledAt = useMemo(() => {
    if (mode !== 'schedule') return undefined
    const [y, m, d] = date.split('-').map(Number)
    const [hh, mm] = time.split(':').map(Number)
    return new Date(y, m - 1, d, hh, mm)
  }, [mode, date, time])
  const scheduleInPast =
    scheduledAt !== undefined && scheduledAt.getTime() <= openedAt
  const canSubmit = trimmed.length > 0 && !scheduleInPast && !isPending

  const dateLabel = dates.find((o) => o.value === date)?.label ?? date

  const submit = async () => {
    if (!id || !canSubmit) return
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
    try {
      const created = await startLiveRoom({
        id,
        input: {
          title: trimmed,
          startsAt: scheduledAt?.toISOString(),
          timezone,
          speakerIds: speakers.map((s) => s.userId),
          notifyMembers: true,
        },
      })
      if (mode === 'now' && created?.id) {
        router.replace(`/(circles)/${id}/live/${created.id}`)
      } else {
        showToast(
          mode === 'now' ? 'Your live room is on.' : 'Live room scheduled.',
          'success',
        )
        router.back()
      }
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : 'Could not create the live room. Please try again.',
        'error',
      )
    }
  }

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.bgAlt }]}
      edges={['top', 'bottom']}
    >
      <View style={styles.header}>
        <Pressable
          style={[styles.backButton, { backgroundColor: theme.surface }]}
          onPress={() => router.back()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Icon name="chevron.left" size={18} tintColor={theme.text} />
        </Pressable>
        <Text variant="h3" style={styles.title}>
          Create Live Room
        </Text>
        <View style={styles.backButton} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.label, { color: theme.textAlt }]}>Room Title</Text>
        <TextInput
          value={title}
          onChangeText={(value) => setTitle(value.slice(0, TITLE_MAX))}
          placeholder="Name your live room"
          placeholderTextColor={theme.textMuted}
          style={[
            styles.input,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              color: theme.text,
            },
          ]}
          accessibilityLabel="Room title"
        />

        <Text style={[styles.label, { color: theme.textAlt }]}>
          Start Options
        </Text>
        <OptionCard
          icon="video"
          title="Start Now"
          subtitle="Go live immediately"
          selected={mode === 'now'}
          onPress={() => setMode('now')}
        />
        <OptionCard
          icon="calendar"
          title="Schedule for later"
          subtitle="Choose date and time"
          selected={mode === 'schedule'}
          onPress={() => setMode('schedule')}
        >
          {mode === 'schedule' && (
            <View style={styles.scheduleFields}>
              <View style={styles.fieldBlock}>
                <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
                  Date
                </Text>
                <Pressable
                  style={[styles.field, { borderColor: theme.border }]}
                  onPress={() => setDateSheet(true)}
                  accessibilityRole="button"
                  accessibilityLabel="Choose date"
                >
                  <Text style={[styles.fieldValue, { color: theme.text }]}>
                    {dateLabel}
                  </Text>
                  <Icon name="chevron.down" size={12} tintColor={theme.text} />
                </Pressable>
              </View>
              <View style={styles.fieldBlock}>
                <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
                  Time
                </Text>
                <Pressable
                  style={[styles.field, { borderColor: theme.border }]}
                  onPress={() => setTimeSheet(true)}
                  accessibilityRole="button"
                  accessibilityLabel="Choose time"
                >
                  <Text style={[styles.fieldValue, { color: theme.text }]}>
                    {time}
                  </Text>
                  <Icon name="chevron.down" size={12} tintColor={theme.text} />
                </Pressable>
              </View>
            </View>
          )}
        </OptionCard>
        {scheduleInPast && (
          <Text style={[styles.warning, { color: theme.danger }]}>
            Pick a time in the future.
          </Text>
        )}

        <Text style={[styles.label, { color: theme.textAlt }]}>
          Who can speak?
        </Text>
        {speakers.length === 0 ? (
          <Pressable
            style={[styles.card, { backgroundColor: theme.surface }]}
            onPress={() => setSpeakerSheet(true)}
            accessibilityRole="button"
          >
            <View style={styles.cardRow}>
              <IconBubble icon="mic" />
              <View style={styles.cardText}>
                <Text style={[styles.cardTitle, { color: theme.text }]}>
                  Select Speakers{' '}
                  <Text style={[styles.optional, { color: theme.textMuted }]}>
                    (Optional)
                  </Text>
                </Text>
                <Text style={[styles.cardSubtitle, { color: theme.textMuted }]}>
                  Choose members to invite as speakers
                </Text>
              </View>
              <Icon name="chevron.right" size={14} tintColor={theme.text} />
            </View>
          </Pressable>
        ) : (
          <View style={[styles.card, { backgroundColor: theme.surface }]}>
            <View style={styles.speakersHeader}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>
                Speakers ({speakers.length})
              </Text>
              <Pressable
                onPress={() => setSpeakerSheet(true)}
                accessibilityRole="button"
                hitSlop={8}
              >
                <Text style={[styles.addMore, { color: theme.brandText }]}>
                  + Add More
                </Text>
              </Pressable>
            </View>
            {speakers.map((speaker) => (
              <View key={speaker.userId} style={styles.speakerRow}>
                <Avatar
                  source={
                    speaker.avatarUrl ? { uri: speaker.avatarUrl } : undefined
                  }
                  initials={initialsOf(speaker.displayName)}
                  size="sm"
                />
                <View style={styles.cardText}>
                  <Text style={[styles.cardTitle, { color: theme.text }]}>
                    {speaker.displayName}
                  </Text>
                  {!!speaker.handle && (
                    <Text
                      style={[styles.cardSubtitle, { color: theme.textMuted }]}
                    >
                      @{speaker.handle}
                    </Text>
                  )}
                </View>
                <Pressable
                  onPress={() =>
                    setSpeakers((list) =>
                      list.filter((s) => s.userId !== speaker.userId),
                    )
                  }
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${speaker.displayName}`}
                >
                  <Icon name="xmark" size={14} tintColor={theme.text} />
                </Pressable>
              </View>
            ))}
          </View>
        )}

        <Pressable
          style={[
            styles.submit,
            {
              backgroundColor: theme.brandText,
              opacity: canSubmit ? 1 : 0.5,
            },
          ]}
          onPress={submit}
          disabled={!canSubmit}
          accessibilityRole="button"
        >
          <Text style={styles.submitText}>
            {isPending
              ? 'Starting…'
              : mode === 'now'
                ? 'Go Live Now'
                : 'Schedule Live'}
          </Text>
        </Pressable>
      </ScrollView>

      {id ? (
        <SpeakerPickerSheet
          visible={speakerSheet}
          spaceId={id}
          initial={speakers}
          onClose={() => setSpeakerSheet(false)}
          onContinue={(picked) => {
            setSpeakers(picked)
            setSpeakerSheet(false)
          }}
        />
      ) : null}
      <OptionSheet
        visible={dateSheet}
        title="Date"
        options={dates}
        selected={date}
        onSelect={setDate}
        onClose={() => setDateSheet(false)}
      />
      <OptionSheet
        visible={timeSheet}
        title="Time"
        options={TIME_OPTIONS}
        selected={time}
        onSelect={setTime}
        onClose={() => setTimeSheet(false)}
      />
    </SafeAreaView>
  )
}

type IconName = ComponentProps<typeof Icon>['name']

function IconBubble({ icon }: { icon: IconName }) {
  const theme = useTheme()
  return (
    <View style={[styles.bubble, { backgroundColor: theme.brandSoft }]}>
      <Icon name={icon} size={18} tintColor={theme.brandText} />
    </View>
  )
}

function OptionCard({
  icon,
  title,
  subtitle,
  selected,
  onPress,
  children,
}: {
  icon: IconName
  title: string
  subtitle: string
  selected: boolean
  onPress: () => void
  children?: ReactNode
}) {
  const theme = useTheme()
  return (
    <Pressable
      style={[styles.card, { backgroundColor: theme.surface }]}
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
    >
      <View style={styles.cardRow}>
        <IconBubble icon={icon} />
        <View style={styles.cardText}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>{title}</Text>
          <Text style={[styles.cardSubtitle, { color: theme.textMuted }]}>
            {subtitle}
          </Text>
        </View>
        <View
          style={[
            styles.radio,
            { borderColor: selected ? theme.brandText : theme.textMuted },
          ]}
        >
          {selected && (
            <View
              style={[styles.radioDot, { backgroundColor: theme.brandText }]}
            />
          )}
        </View>
      </View>
      {children}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  noAccess: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 32,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 17,
  },
  content: {
    padding: 16,
    gap: 12,
  },
  label: {
    fontSize: 15,
    marginTop: 6,
  },
  input: {
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontSize: 16,
  },
  card: {
    borderRadius: 18,
    padding: 14,
    gap: 12,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cardText: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '500',
  },
  cardSubtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  optional: {
    fontSize: 14,
    fontWeight: '400',
  },
  bubble: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
  },
  scheduleFields: {
    flexDirection: 'row',
    gap: 10,
  },
  fieldBlock: {
    flex: 1,
    gap: 6,
  },
  fieldLabel: {
    fontSize: 13,
  },
  field: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldValue: {
    fontSize: 15,
  },
  warning: {
    fontSize: 13,
  },
  speakersHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  addMore: {
    fontSize: 15,
    fontWeight: '600',
  },
  speakerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  submit: {
    marginTop: 12,
    height: 56,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: {
    color: colors.light.neutral.white,
    fontSize: 17,
    fontWeight: '600',
  },
})
