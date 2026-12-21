import { Icon } from '@/components/ui/Icon'
import { useTheme } from '@/hooks/use-theme'
import type { SymbolViewProps } from 'expo-symbols'
import { Pressable, StyleSheet, View } from 'react-native'

import { Text } from '@/components/ui/Text'
import { shadows } from '@/theme/shadows'
import { AppModal } from '@/components/ui/AppModal'

export interface HeaderMenuItem {
  icon: SymbolViewProps['name']
  label: string
  onPress: () => void
  destructive?: boolean
}

interface HeaderMenuProps {
  visible: boolean
  onClose: () => void
  items: HeaderMenuItem[]
  topOffset: number
}

export function HeaderMenu({
  visible,
  onClose,
  items,
  topOffset,
}: HeaderMenuProps) {
  const theme = useTheme()
  return (
    <AppModal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <View
          style={[
            styles.menu,
            { backgroundColor: theme.surface },
            { top: topOffset },
          ]}
        >
          {items.map((item, i) => (
            <Pressable
              key={item.label}
              style={[
                styles.item,
                i > 0 && [styles.itemDivider, { borderTopColor: theme.border }],
              ]}
              onPress={() => {
                onClose()
                item.onPress()
              }}
            >
              <Icon
                name={item.icon}
                size={16}
                tintColor={item.destructive ? theme.danger : theme.textAlt}
              />
              <Text
                style={[
                  [styles.itemLabel, { color: theme.textAlt }],
                  item.destructive && [
                    styles.itemLabelDestructive,
                    { color: theme.danger },
                  ],
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </Pressable>
    </AppModal>
  )
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
  },
  menu: {
    position: 'absolute',
    right: 16,
    width: 190,
    borderRadius: 16,
    paddingVertical: 6,
    ...shadows.lg,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  itemDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  itemLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  itemLabelDestructive: {},
})
