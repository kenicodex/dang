import { LoadingState } from '@/components/ui/ContentState'
import { useTheme } from '@/hooks/use-theme'
import { router, useLocalSearchParams } from 'expo-router'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { Icon } from '@/components/ui/Icon'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Text } from '@/components/ui/Text'
import { EmptyState } from '@/components/ui/EmptyState'
import { SpaceCard } from '@/components/community/SpaceCard'
import { useSpaces } from '@/api/hooks/spaces.hooks'
import { useMemberProfile } from '@/api/hooks/users.hooks'
import { useCommunityStore } from '@/store/useCommunityStore'
import { colors } from '@/theme/colors'
import { usePullToRefresh } from '@/hooks/usePullToRefresh'

export default function SpacesInCommonScreen() {
  const theme = useTheme()
  const { refreshControl } = usePullToRefresh()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { data: member } = useMemberProfile(id ?? '')
  const { data: spacesPage, isLoading: spacesLoading } = useSpaces()
  const joinedSpaceIds = useCommunityStore((s) => s.joinedSpaceIds)

  const commonSpaces = (spacesPage?.items ?? []).filter(
    (space) =>
      joinedSpaceIds.includes(space.id) &&
      !!member?.joinedSpaceIds?.includes(space.id),
  )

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
          Spaces in common
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        refreshControl={refreshControl}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {spacesLoading ? (
          <LoadingState variant="card" count={3} />
        ) : commonSpaces.length > 0 ? (
          commonSpaces.map((space) => (
            <SpaceCard
              key={space.id}
              space={space}
              onPress={() => router.push(`/(community)/channel/${space.id}`)}
            />
          ))
        ) : (
          <EmptyState
            icon={
              <Icon
                name="person.2"
                size={36}
                tintColor={colors.light.primary[300]}
              />
            }
            title="No spaces in common"
            description={
              member
                ? `You and ${member.displayName} don't share any spaces yet.`
                : undefined
            }
          />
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
    paddingTop: 16,
    paddingBottom: 40,
    gap: 12,
  },
})
