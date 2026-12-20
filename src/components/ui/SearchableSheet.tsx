import { useMemo, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { TextInput } from '@/components/ui/AppText'

import { Icon } from '@/components/ui/Icon'
import { Sheet } from '@/components/ui/Sheet'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'
import { colors } from '@/theme/colors'

export interface SearchableOption {
  key: string
  label: string
  /** Emoji shown before the label, e.g. a country flag. */
  icon?: string
  /** Shown on the right, e.g. a dial code. */
  trailing?: string
}

interface SearchableSheetProps {
  visible: boolean
  onClose: () => void
  title: string
  options: readonly SearchableOption[]
  selectedKey?: string
  onSelect: (key: string) => void
  searchPlaceholder?: string
}

/** A bottom sheet list with a search box that filters options as you type. */
export function SearchableSheet({
  visible,
  onClose,
  title,
  options,
  selectedKey,
  onSelect,
  searchPlaceholder = 'Search',
}: SearchableSheetProps) {
  const theme = useTheme()
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.trailing ?? '').toLowerCase().includes(q),
    )
  }, [options, query])

  const close = () => {
    setQuery('')
    onClose()
  }

  return (
    <Sheet visible={visible} onClose={close} title={title}>
      <View
        style={[
          styles.search,
          { backgroundColor: theme.surfaceAlt, borderColor: theme.border },
        ]}
      >
        <Icon name="magnifyingglass" size={14} tintColor={theme.textSoft} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={searchPlaceholder}
          placeholderTextColor={theme.textSoft}
          autoCorrect={false}
          autoCapitalize="none"
          clearButtonMode="while-editing"
          accessibilityLabel={searchPlaceholder}
          style={[styles.searchInput, { color: theme.text }]}
        />
      </View>

      <ScrollView
        style={styles.list}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {filtered.map((o) => (
          <Pressable
            key={o.key}
            accessibilityRole="button"
            onPress={() => {
              onSelect(o.key)
              close()
            }}
            style={[styles.row, { borderBottomColor: theme.border }]}
          >
            {o.icon ? <Text style={styles.icon}>{o.icon}</Text> : null}
            <Text style={[styles.label, { color: theme.text }]}>{o.label}</Text>
            {o.trailing ? (
              <Text style={[styles.trailing, { color: theme.textMuted }]}>
                {o.trailing}
              </Text>
            ) : null}
            {selectedKey === o.key && (
              <Icon
                name="checkmark"
                size={16}
                weight="bold"
                tintColor={colors.light.primary[500]}
              />
            )}
          </Pressable>
        ))}
        {filtered.length === 0 && (
          <Text style={[styles.empty, { color: theme.textMuted }]}>
            No matches for “{query.trim()}”
          </Text>
        )}
      </ScrollView>
    </Sheet>
  )
}

const styles = StyleSheet.create({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 8,
  },
  searchInput: { flex: 1, fontSize: 15, padding: 0 },
  list: { maxHeight: 420 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  icon: { fontSize: 18 },
  label: { flex: 1, fontSize: 15 },
  trailing: { fontSize: 14 },
  empty: { textAlign: 'center', paddingVertical: 24, fontSize: 14 },
})
