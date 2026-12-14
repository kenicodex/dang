import { useState } from 'react'
import { ActivityIndicator } from 'react-native'
import { SwipeTabs } from '@/components/ui/SwipeTabs'
import { useTheme } from '@/hooks/use-theme'
import { router } from 'expo-router'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { Icon } from '@/components/ui/Icon'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Text } from '@/components/ui/Text'
import {} from '@/components/ui/'
import { EmptyState } from '@/components/ui/EmptyState'
import { RequestCard } from '@/components/support/RequestCard'
import { useSupportTickets } from '@/api/hooks/support.hooks'
import { toSupportRequest } from '@/lib/support/tickets'
import { colors } from '@/theme/colors'
import { shadows } from '@/theme/shadows'

type RequestsTab = 'all' | 'resolved'

export default function MyRequestsScreen() {
  const theme = useTheme()
  const ticketsQuery = useSupportTickets()
  const requests = (ticketsQuery.data?.items ?? []).map(toSupportRequest)
  const [tab, setTab] = useState<RequestsTab>('all')

  const visibleFor = (page: RequestsTab) =>
    page === 'resolved'
      ? requests.filter((r) => r.status === 'resolved')
      : requests

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: theme.bgAlt },
        { backgroundColor: theme.bgAlt },
      ]}
      edges={['top']}
    >
      <View style={styles.header}>
        <Pressable
          style={[
            styles.backButton,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
          onPress={() => router.back()}
          hitSlop={8}
        >
          <Icon name="chevron.left" size={18} tintColor={theme.text} />
        </Pressable>
        <Text variant="h3" style={styles.headerTitle}>
          My Requests
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <SwipeTabs
        tabs={[
          { value: 'all', label: 'All' },
          { value: 'resolved', label: 'Resolved' },
        ]}
        value={tab}
        onChange={setTab}
        stretch={false}
        style={styles.tabs}
      >
        {(page) => (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            {ticketsQuery.isPending ? (
              <ActivityIndicator
                style={styles.loading}
                color={colors.light.primary[500]}
              />
            ) : ticketsQuery.isError ? (
              <Pressable onPress={() => ticketsQuery.refetch()}>
                <Text style={[styles.loading, { color: theme.textMuted }]}>
                  Could not load your requests. Tap to try again.
                </Text>
              </Pressable>
            ) : visibleFor(page).length > 0 ? (
              visibleFor(page).map((request) => (
                <RequestCard
                  key={request.id}
                  request={request}
                  onPress={() =>
                    router.push(`/(account)/help/request/${request.id}`)
                  }
                />
              ))
            ) : (
              <EmptyState
                icon={
                  <Icon
                    name="bubble.left"
                    size={40}
                    tintColor={colors.light.primary[300]}
                  />
                }
                title="Start your message"
                description="Start a conversation with our support team."
                actionLabel="Contact support"
                onAction={() => router.push('/(account)/help/contact')}
              />
            )}
          </ScrollView>
        )}
      </SwipeTabs>

      <Pressable
        style={styles.fab}
        onPress={() => router.push('/(account)/help/contact')}
      >
        <Icon
          name="bubble.left.and.bubble.right.fill"
          size={22}
          tintColor={colors.light.neutral.white}
        />
      </Pressable>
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
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 17,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 40,
  },
  tabs: {
    paddingHorizontal: 20,
    marginTop: 16,
  },
  loading: {
    marginTop: 40,
    textAlign: 'center',
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 100,
    gap: 12,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.light.primary[500],
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.lg,
  },
})
