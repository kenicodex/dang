import { LoadingState } from '@/components/ui/ContentState'
import { useTheme } from '@/hooks/use-theme'
import { router } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'
import { FlashList } from '@shopify/flash-list'
import { Icon } from '@/components/ui/Icon'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Text } from '@/components/ui/Text'
import { EmptyState } from '@/components/ui/EmptyState'
import { useMembersStore } from '@/store/useMembersStore'
import { usePullToRefresh } from '@/hooks/usePullToRefresh'
import { colors } from '@/theme/colors'
import type { MemberProfile } from '@/types/members'
import { MemberListRow } from './MemberListRow'

interface MemberListScreenProps {
  title: string
  members: MemberProfile[]
  showLocation?: boolean
  emptyMessage?: string
  /** Shows skeleton rows while the list is fetching, before the empty state can appear. */
  loading?: boolean
}

export function MemberListScreen({
  title,
  members,
  showLocation,
  emptyMessage,
  loading = false,
}: MemberListScreenProps) {
  const theme = useTheme()
  const followingIds = useMembersStore((s) => s.followingIds)
  const toggleFollow = useMembersStore((s) => s.toggleFollow)
  const { refreshControl } = usePullToRefresh()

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
          {title}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <FlashList
        refreshControl={refreshControl}
        data={members}
        keyExtractor={(member) => member.id}
        renderItem={({ item: member }) => (
          <MemberListRow
            member={member}
            showLocation={showLocation}
            isFollowing={followingIds.includes(member.id)}
            onPress={() => router.push(`/(community)/profile/${member.id}`)}
            onToggleFollow={() => toggleFollow(member.id)}
          />
        )}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        extraData={followingIds}
        ListEmptyComponent={
          loading ? (
            <LoadingState variant="list" count={5} />
          ) : (
            <EmptyState
              icon={
                <Icon
                  name="person.2"
                  size={36}
                  tintColor={colors.light.primary[300]}
                />
              }
              title="Nobody here yet"
              description={emptyMessage ?? 'Check back soon.'}
            />
          )
        }
      />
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
    fontSize: 18,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 40,
  },
})
