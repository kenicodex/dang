import { TextInput } from '@/components/ui/AppText'
import { useMemo, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSpaceMembers } from '@/api/hooks/spaces.hooks'
import {
  spaceMemberKey,
  spaceMemberUserId,
  spaceMemberView,
} from '@/api/services/spaces.service'
import { Avatar } from '@/components/ui/Avatar'
import { Icon } from '@/components/ui/Icon'
import { Sheet } from '@/components/ui/Sheet'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'
import { initialsOf } from '@/lib/initials'
import { colors } from '@/theme/colors'

export interface Speaker {
  userId: string
  displayName: string
  handle: string
  avatarUrl?: string
}

export const MAX_SPEAKERS = 10

interface SpeakerPickerSheetProps {
  visible: boolean
  spaceId: string
  initial: Speaker[]
  onClose: () => void
  onContinue: (speakers: Speaker[]) => void
}

/** Checkbox list of space members who can speak in the room (up to MAX_SPEAKERS). */
export function SpeakerPickerSheet({
  visible,
  spaceId,
  initial,
  onClose,
  onContinue,
}: SpeakerPickerSheetProps) {
  const theme = useTheme()
  const { data: members = [], isPending } = useSpaceMembers(spaceId)
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState<Map<string, Speaker>>(new Map())

  // Start from the speakers already chosen each time the sheet opens.
  const openKey = visible ? 'open' : 'closed'
  const [lastOpen, setLastOpen] = useState(openKey)
  if (openKey !== lastOpen) {
    setLastOpen(openKey)
    if (visible) {
      setPicked(new Map(initial.map((s) => [s.userId, s])))
      setQuery('')
    }
  }

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return members
      .map((member) => ({ member, view: spaceMemberView(member) }))
      .filter(({ member }) => !!spaceMemberUserId(member))
      .filter(({ view }) => {
        if (!needle) return true
        return (
          view.displayName.toLowerCase().includes(needle) ||
          (view.handle ?? '').toLowerCase().includes(needle)
        )
      })
  }, [members, query])

  const toggle = (speaker: Speaker) => {
    setPicked((prev) => {
      const next = new Map(prev)
      if (next.has(speaker.userId)) next.delete(speaker.userId)
      else if (next.size < MAX_SPEAKERS) next.set(speaker.userId, speaker)
      return next
    })
  }

  return (
    <Sheet visible={visible} onClose={onClose} title="Select Speakers">
      <View style={[styles.search, { backgroundColor: theme.bgAlt }]}>
        <Icon name="magnifyingglass" size={16} tintColor={theme.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search members"
          placeholderTextColor={theme.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          style={[styles.searchInput, { color: theme.text }]}
        />
      </View>
      <ScrollView style={styles.list} keyboardShouldPersistTaps="handled">
        {isPending ? (
          <Text style={[styles.hint, { color: theme.textMuted }]}>
            Loading members…
          </Text>
        ) : rows.length === 0 ? (
          <Text style={[styles.hint, { color: theme.textMuted }]}>
            No members found.
          </Text>
        ) : (
          rows.map(({ member, view }) => {
            const userId = spaceMemberUserId(member) ?? spaceMemberKey(member)
            const speaker: Speaker = {
              userId,
              displayName: view.displayName,
              handle: view.handle ?? '',
              avatarUrl: view.avatarUrl ?? undefined,
            }
            const isOn = picked.has(userId)
            return (
              <Pressable
                key={userId}
                style={styles.row}
                onPress={() => toggle(speaker)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isOn }}
              >
                <Avatar
                  source={view.avatarUrl ? { uri: view.avatarUrl } : undefined}
                  initials={initialsOf(view.displayName)}
                  size="sm"
                />
                <View style={styles.rowText}>
                  <Text style={[styles.name, { color: theme.text }]}>
                    {view.displayName}
                  </Text>
                  {!!view.handle && (
                    <Text style={[styles.handle, { color: theme.textMuted }]}>
                      @{view.handle}
                    </Text>
                  )}
                </View>
                <View
                  style={[
                    styles.checkbox,
                    {
                      borderColor: isOn ? theme.brandText : theme.border,
                      backgroundColor: isOn ? theme.brandText : 'transparent',
                    },
                  ]}
                >
                  {isOn && (
                    <Icon
                      name="checkmark"
                      size={12}
                      tintColor={colors.light.neutral.white}
                    />
                  )}
                </View>
              </Pressable>
            )
          })
        )}
      </ScrollView>
      <Pressable
        style={[styles.primary, { backgroundColor: theme.brandText }]}
        onPress={() => onContinue([...picked.values()])}
        accessibilityRole="button"
      >
        <Text style={styles.primaryText}>Continue</Text>
      </Pressable>
    </Sheet>
  )
}

export interface OptionItem<T extends string> {
  value: T
  label: string
}

interface OptionSheetProps<T extends string> {
  visible: boolean
  title: string
  options: OptionItem<T>[]
  selected: T
  onSelect: (value: T) => void
  onClose: () => void
}

/** A plain list of choices, used for the date and time fields. */
export function OptionSheet<T extends string>({
  visible,
  title,
  options,
  selected,
  onSelect,
  onClose,
}: OptionSheetProps<T>) {
  const theme = useTheme()
  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      <ScrollView style={styles.list}>
        {options.map((option) => {
          const isOn = option.value === selected
          return (
            <Pressable
              key={option.value}
              style={styles.optionRow}
              onPress={() => {
                onSelect(option.value)
                onClose()
              }}
              accessibilityRole="button"
            >
              <Text style={[styles.name, { color: theme.text }]}>
                {option.label}
              </Text>
              {isOn && (
                <Icon name="checkmark" size={14} tintColor={theme.brandText} />
              )}
            </Pressable>
          )
        })}
      </ScrollView>
    </Sheet>
  )
}

const styles = StyleSheet.create({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    borderRadius: 999,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 0,
  },
  list: {
    maxHeight: 420,
  },
  hint: {
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: 24,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  rowText: {
    flex: 1,
  },
  name: {
    fontSize: 15,
    fontWeight: '500',
  },
  handle: {
    fontSize: 13,
    marginTop: 1,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  primary: {
    marginTop: 16,
    height: 52,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    color: colors.light.neutral.white,
    fontSize: 16,
    fontWeight: '600',
  },
})
