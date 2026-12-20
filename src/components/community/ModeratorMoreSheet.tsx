import type { ComponentProps } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'

import { Icon } from '@/components/ui/Icon'
import { Sheet } from '@/components/ui/Sheet'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'

interface ModeratorMoreSheetProps {
  visible: boolean
  onClose: () => void
  onCreatePost: () => void
  onCreateLiveRoom: () => void
  onInviteModerators: () => void
  onInviteMembers: () => void
}

/** "More actions" sheet for moderators of a space. */
export function ModeratorMoreSheet({
  visible,
  onClose,
  onCreatePost,
  onCreateLiveRoom,
  onInviteModerators,
  onInviteMembers,
}: ModeratorMoreSheetProps) {
  const rows = [
    {
      icon: 'square.and.pencil',
      title: 'Create Post',
      subtitle: 'Share your thoughts, ideas or updates',
      onPress: onCreatePost,
    },
    {
      icon: 'dot.radiowaves.left.and.right',
      title: 'Create Live Room',
      subtitle: 'Start a voice conversation with members',
      onPress: onCreateLiveRoom,
    },
    {
      icon: 'person.badge.plus',
      title: 'Invite Moderators',
      subtitle: 'Add members to help manage this space.',
      onPress: onInviteModerators,
    },
    {
      icon: 'person.2',
      title: 'Invite Members',
      subtitle: 'Invite members to join this space.',
      onPress: onInviteMembers,
    },
  ] as const

  return (
    <Sheet visible={visible} onClose={onClose} title="More actions">
      {rows.map((row) => (
        <ActionRow key={row.title} {...row} />
      ))}
    </Sheet>
  )
}

function ActionRow({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: ComponentProps<typeof Icon>['name']
  title: string
  subtitle: string
  onPress: () => void
}) {
  const theme = useTheme()
  return (
    <Pressable
      style={styles.row}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
    >
      <View style={[styles.iconCircle, { backgroundColor: theme.brandSoft }]}>
        <Icon name={icon} size={18} tintColor={theme.brandText} />
      </View>
      <View style={styles.text}>
        <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>
          {subtitle}
        </Text>
      </View>
      <Icon name="chevron.right" size={16} tintColor={theme.text} />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '500',
  },
  subtitle: {
    fontSize: 13,
    marginTop: 2,
  },
})
