import { Pressable, StyleSheet, View } from 'react-native'

import { Icon } from '@/components/ui/Icon'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'

interface ModeratorOverviewProps {
  pendingCount: number
  onQueuePress: () => void
  onCreatePost: () => void
  onInviteMembers: () => void
  onManageMods: () => void
}

/** Overview tab for moderators: the moderation queue and quick actions. */
export function ModeratorOverview({
  pendingCount,
  onQueuePress,
  onCreatePost,
  onInviteMembers,
  onManageMods,
}: ModeratorOverviewProps) {
  const theme = useTheme()
  const hasPending = pendingCount > 0
  const actions = [
    { icon: 'square.and.pencil', label: 'Create Post', onPress: onCreatePost },
    {
      icon: 'person.badge.plus',
      label: 'Invite Members',
      onPress: onInviteMembers,
    },
    { icon: 'gearshape', label: 'Manage Mods', onPress: onManageMods },
  ] as const

  return (
    <View style={styles.wrap}>
      <Pressable
        style={[
          styles.queueCard,
          { backgroundColor: hasPending ? theme.dangerSoft : theme.brandSoft },
        ]}
        onPress={onQueuePress}
        accessibilityRole="button"
        accessibilityLabel="Moderation queue"
      >
        <View
          style={[
            styles.queueIcon,
            { backgroundColor: hasPending ? theme.surface : theme.surface },
          ]}
        >
          <Icon
            name="square.stack.3d.up.fill"
            size={20}
            tintColor={hasPending ? theme.danger : theme.brandText}
          />
        </View>
        <View style={styles.queueText}>
          <Text style={[styles.queueTitle, { color: theme.text }]}>
            Moderation Queue
          </Text>
          <Text
            style={[
              styles.queueSubtitle,
              { color: hasPending ? theme.danger : theme.textMuted },
            ]}
          >
            {pendingCount} pending {pendingCount === 1 ? 'post' : 'posts'}
          </Text>
        </View>
        <Icon name="chevron.right" size={16} tintColor={theme.text} />
      </Pressable>

      <View style={[styles.card, { backgroundColor: theme.surface }]}>
        <Text style={[styles.cardTitle, { color: theme.text }]}>
          Quick Actions
        </Text>
        <View style={styles.tiles}>
          {actions.map((action) => (
            <Pressable
              key={action.label}
              style={[styles.tile, { backgroundColor: theme.brandSoft }]}
              onPress={action.onPress}
              accessibilityRole="button"
              accessibilityLabel={action.label}
            >
              <Icon name={action.icon} size={22} tintColor={theme.brandText} />
              <Text style={[styles.tileLabel, { color: theme.text }]}>
                {action.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: {
    gap: 14,
    paddingTop: 16,
  },
  queueCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 18,
    padding: 14,
  },
  queueIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  queueText: {
    flex: 1,
  },
  queueTitle: {
    fontSize: 16,
    fontWeight: '500',
  },
  queueSubtitle: {
    fontSize: 14,
    marginTop: 2,
  },
  card: {
    borderRadius: 18,
    padding: 16,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '500',
    marginBottom: 12,
  },
  tiles: {
    flexDirection: 'row',
    gap: 10,
  },
  tile: {
    flex: 1,
    height: 92,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  tileLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
})
