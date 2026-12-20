import { TextInput } from '@/components/ui/AppText'
import { LoadingState } from '@/components/ui/ContentState'
import { useTheme } from '@/hooks/use-theme'
import { useMemo, useState } from 'react'
import { useRouter } from 'expo-router'
import { Icon } from '@/components/ui/Icon'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Text } from '@/components/ui/Text'
import { SpaceCard } from '@/components/community/SpaceCard'
import { CATEGORIES } from '@/components/community/spaces.data'
import { useSpaces } from '@/api/hooks/spaces.hooks'
import { colors } from '@/theme/colors'
import { EmptyState } from '@/components/ui/EmptyState'
import { usePullToRefresh } from '@/hooks/usePullToRefresh'

export default function SpaceSearchScreen() {
  const theme = useTheme()
  const { refreshControl } = usePullToRefresh()
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')

  const { data: spacesPage, isLoading: spacesLoading } = useSpaces(
    category === 'All' ? undefined : { category },
  )
  const spaces = spacesPage?.items ?? []

  const results = useMemo(() => {
    const trimmed = query.trim().toLowerCase()
    if (trimmed.length === 0) return spaces
    return spaces.filter((space) => space.name.toLowerCase().includes(trimmed))
  }, [query, spaces])

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: theme.bg },
        { backgroundColor: theme.bg },
      ]}
      edges={['top']}
    >
      <View style={styles.header}>
        <Pressable hitSlop={12} onPress={() => router.back()}>
          <Icon name="chevron.left" size={20} tintColor={theme.text} />
        </Pressable>
        <View
          style={[
            styles.searchField,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
        >
          <Icon name="magnifyingglass" size={16} tintColor={theme.textSoft} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search for a space"
            placeholderTextColor={theme.textSoft}
            style={[styles.searchInput, { color: theme.text }]}
            autoFocus
          />
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.categoryScroll}
        contentContainerStyle={styles.categoryContent}
      >
        {CATEGORIES.map((c) => {
          const isSelected = category === c
          return (
            <Pressable
              key={c}
              onPress={() => setCategory(c)}
              style={[
                [styles.categoryPill, { backgroundColor: theme.surface }],
                isSelected && styles.categoryPillSelected,
              ]}
            >
              <Text
                style={[
                  [styles.categoryLabel, { color: theme.text }],
                  isSelected && styles.categoryLabelSelected,
                ]}
              >
                {c}
              </Text>
            </Pressable>
          )
        })}
      </ScrollView>

      <ScrollView
        refreshControl={refreshControl}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      >
        {spacesLoading && <LoadingState variant="card" count={3} />}
        {results.map((space) => (
          <SpaceCard
            key={space.id}
            space={space}
            onPress={() => router.push(`/(community)/channel/${space.id}`)}
          />
        ))}
        {!spacesLoading && results.length === 0 && (
          <EmptyState title="No spaces found" />
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  searchField: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
  },
  categoryScroll: {
    flexGrow: 0,
    marginTop: 14,
  },
  categoryContent: {
    paddingHorizontal: 20,
    gap: 8,
  },
  categoryPill: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
  },
  categoryPillSelected: {
    backgroundColor: colors.light.primary[500],
  },
  categoryLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  categoryLabelSelected: {
    color: colors.light.neutral.white,
  },
  list: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 32,
    gap: 12,
  },
  empty: {
    textAlign: 'center',
    marginTop: 40,
  },
})
