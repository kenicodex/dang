import { TextInput } from '@/components/ui/AppText'
import { useEffect, useState } from 'react'
import { router } from 'expo-router'
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useHelpSearch } from '@/api/hooks/help.hooks'
import { BackButton } from '@/components/ui/BackButton'
import { Icon } from '@/components/ui/Icon'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'
import { colors } from '@/theme/colors'

const DEBOUNCE_MS = 300

export default function HelpSearchScreen() {
  const theme = useTheme()
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const searchQuery = useHelpSearch(debounced)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [query])

  const results = searchQuery.data ?? []

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.bgAlt }]}
      edges={['top']}
    >
      <View style={styles.header}>
        <BackButton />
        <View style={[styles.searchBox, { backgroundColor: theme.surface }]}>
          <Icon name="magnifyingglass" size={16} tintColor={theme.textSoft} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search help articles"
            placeholderTextColor={theme.textSoft}
            autoFocus
            returnKeyType="search"
            style={[styles.input, { color: theme.text }]}
            accessibilityLabel="Search help"
          />
        </View>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        {!debounced ? (
          <Text style={[styles.hint, { color: theme.textMuted }]}>
            Type what you need help with.
          </Text>
        ) : searchQuery.isPending ? (
          <ActivityIndicator color={colors.light.primary[500]} />
        ) : searchQuery.isError ? (
          <Text style={[styles.hint, { color: theme.textMuted }]}>
            Search is unavailable right now. Try again later.
          </Text>
        ) : results.length === 0 ? (
          <Text style={[styles.hint, { color: theme.textMuted }]}>
            No articles match “{debounced}”.
          </Text>
        ) : (
          results.map((item) => (
            <Pressable
              key={item.id}
              style={[styles.row, { backgroundColor: theme.surface }]}
              onPress={() => router.push(`/(account)/help/article/${item.id}`)}
            >
              <Text style={[styles.rowText, { color: theme.text }]}>
                {item.question}
              </Text>
              <Icon name="chevron.right" size={16} tintColor={theme.textSoft} />
            </Pressable>
          ))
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
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 999,
    paddingHorizontal: 14,
    height: 42,
  },
  input: {
    flex: 1,
    fontSize: 15,
  },
  content: {
    padding: 20,
    gap: 10,
  },
  hint: {
    textAlign: 'center',
    marginTop: 40,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    padding: 16,
  },
  rowText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
})
