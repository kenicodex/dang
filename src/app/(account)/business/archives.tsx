import { useMemo } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { router } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'

import { ApiError } from '@/api/client'
import {
  useArchiveBusiness,
  useMyBusinesses,
} from '@/api/hooks/directory.hooks'
import { Icon } from '@/components/ui/Icon'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'
import { useUIStore } from '@/store/useUIStore'

export default function BusinessArchivesScreen() {
  const theme = useTheme()
  const showToast = useUIStore((s) => s.showToast)
  const { data: businesses = [] } = useMyBusinesses()
  const restore = useArchiveBusiness()
  const archived = useMemo(
    () => businesses.filter((b) => b.archived),
    [businesses],
  )

  const onRestore = async (id: string) => {
    try {
      await restore.mutateAsync({ id, archived: false })
      showToast('Business restored.', 'success')
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : 'Could not restore this business.',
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
          style={[styles.roundButton, { backgroundColor: theme.surface }]}
          onPress={() => router.back()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Icon name="chevron.left" size={16} tintColor={theme.text} />
        </Pressable>
        <Text variant="h3">Business Archives</Text>
        <View style={styles.roundButton} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {archived.length === 0 && (
          <Text
            style={{
              color: theme.textMuted,
              textAlign: 'center',
              marginTop: 40,
            }}
          >
            No archived businesses.
          </Text>
        )}
        {archived.map((business) => (
          <Pressable
            key={business.id}
            onPress={() => void onRestore(business.id)}
            disabled={restore.isPending}
            accessibilityRole="button"
            accessibilityLabel={`Restore ${business.name}`}
            style={[styles.row, { backgroundColor: theme.surface }]}
          >
            <View style={[styles.icon, { backgroundColor: theme.successSoft }]}>
              <Text>🌱</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: theme.text, fontWeight: '600' }}>
                {business.name}
              </Text>
              {!!business.tagline && (
                <Text style={{ color: theme.textMuted, fontSize: 13 }}>
                  {business.tagline}
                </Text>
              )}
            </View>
            <Text style={{ color: theme.brandText, fontWeight: '600' }}>
              Restore
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  roundButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { paddingHorizontal: 20, gap: 12, paddingBottom: 40 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
  },
  icon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
