import { router } from 'expo-router'
import {
  FlatList,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native'

import { Avatar } from '@/components/ui/Avatar'
import { EmptyState } from '@/components/ui/EmptyState'
import { LoadingState } from '@/components/ui/ContentState'
import { Sheet } from '@/components/ui/Sheet'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'
import { initialsOf } from '@/lib/initials'
import type { MemberProfile } from '@/types/members'

interface MemberListSheetProps {
  visible: boolean
  onClose: () => void
  title: string
  members: MemberProfile[]
  isLoading?: boolean
  emptyTitle: string
}

/** Bottom sheet listing a set of members; tapping a row opens their profile. */
export function MemberListSheet({
  visible,
  onClose,
  title,
  members,
  isLoading,
  emptyTitle,
}: MemberListSheetProps) {
  const theme = useTheme()
  const { height: windowHeight } = useWindowDimensions()

  const openProfile = (id: string) => {
    onClose()
    router.push(`/(community)/profile/${id}`)
  }

  let body
  if (isLoading) {
    body = <LoadingState variant="list" count={4} />
  } else if (members.length === 0) {
    body = <EmptyState title={emptyTitle} />
  } else {
    body = (
      <FlatList
        data={members}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        // Keep the list scrollable inside the sheet's max height.
        style={{ maxHeight: windowHeight * 0.6 }}
        renderItem={({ item }) => (
          <Pressable
            style={styles.row}
            onPress={() => openProfile(item.id)}
            accessibilityRole="button"
            accessibilityLabel={`Open ${item.displayName}'s profile`}
          >
            <Avatar
              uri={item.avatarUrl}
              initials={initialsOf(item.displayName)}
              size="md"
            />
            <View style={styles.info}>
              <Text
                style={[styles.name, { color: theme.text }]}
                numberOfLines={1}
              >
                {item.displayName}
              </Text>
              {!!item.handle && (
                <Text
                  style={[styles.handle, { color: theme.textMuted }]}
                  numberOfLines={1}
                >
                  {item.handle}
                </Text>
              )}
            </View>
          </Pressable>
        )}
      />
    )
  }

  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      {body}
    </Sheet>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  info: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
  },
  handle: {
    fontSize: 13,
  },
})
