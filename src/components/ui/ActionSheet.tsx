import { useTheme } from '@/hooks/use-theme'
import { useRef } from 'react'
import { Platform, Pressable, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Text } from './Text'
import { colors } from '@/theme/colors'
import { AppModal } from '@/components/ui/AppModal'

export interface ActionSheetAction {
  label: string
  onPress: () => void
  destructive?: boolean
}

interface ActionSheetProps {
  visible: boolean
  onClose: () => void
  actions: ActionSheetAction[]
  cancelLabel?: string
}

export function ActionSheet({
  visible,
  onClose,
  actions,
  cancelLabel = 'Cancel',
}: ActionSheetProps) {
  const theme = useTheme()
  // On iOS a picker (camera or photo library) cannot open while this modal is still dismissing,
  // so the chosen action waits for onDismiss. Android runs it straight away.
  const pendingAction = useRef<(() => void) | null>(null)

  return (
    <AppModal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      onDismiss={() => {
        const run = pendingAction.current
        pendingAction.current = null
        run?.()
      }}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <SafeAreaView edges={['bottom']} style={styles.container}>
          <View style={styles.group}>
            {actions.map((action, i) => (
              <Pressable
                key={action.label}
                style={[styles.item, i > 0 && styles.itemDivider]}
                onPress={() => {
                  if (Platform.OS === 'ios')
                    pendingAction.current = action.onPress
                  onClose()
                  if (Platform.OS !== 'ios') action.onPress()
                }}
              >
                <Text
                  style={[
                    styles.itemLabel,
                    action.destructive && [
                      styles.itemLabelDestructive,
                      { color: theme.danger },
                    ],
                  ]}
                >
                  {action.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <Pressable style={styles.cancel} onPress={onClose}>
            <Text style={styles.cancelLabel}>{cancelLabel}</Text>
          </Pressable>
        </SafeAreaView>
      </Pressable>
    </AppModal>
  )
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  container: {
    paddingHorizontal: 8,
    paddingBottom: 8,
    gap: 8,
  },
  group: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: 'rgba(30,30,35,0.92)',
  },
  item: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  itemDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.15)',
  },
  itemLabel: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.light.primary[300],
  },
  itemLabelDestructive: {},
  cancel: {
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    backgroundColor: colors.light.primary[500],
  },
  cancelLabel: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.light.neutral.white,
  },
})
