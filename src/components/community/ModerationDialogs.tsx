import { Pressable, StyleSheet, View } from 'react-native'

import { Icon } from '@/components/ui/Icon'
import { Sheet } from '@/components/ui/Sheet'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'
import { colors } from '@/theme/colors'
import { AppModal } from '@/components/ui/AppModal'

type Tone = 'info' | 'danger'

interface ConfirmDialogProps {
  visible: boolean
  tone: Tone
  title: string
  body: string
  confirmLabel: string
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** Centered "Are you sure" card with Cancel and a coloured confirm button. */
export function ModerationConfirmDialog({
  visible,
  tone,
  title,
  body,
  confirmLabel,
  busy,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const theme = useTheme()
  const isDanger = tone === 'danger'
  const confirmColor = isDanger ? theme.danger : colors.light.semantic.success

  return (
    <AppModal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={styles.dialogWrap}>
        <View style={[styles.dialog, { backgroundColor: theme.surface }]}>
          <View
            style={[
              styles.dialogIcon,
              {
                backgroundColor: isDanger ? theme.dangerSoft : theme.brandSoft,
              },
            ]}
          >
            <Icon
              name={
                isDanger ? 'exclamationmark.circle.fill' : 'info.circle.fill'
              }
              size={18}
              tintColor={isDanger ? theme.danger : theme.brandText}
            />
          </View>
          <Text style={[styles.dialogTitle, { color: theme.text }]}>
            {title}
          </Text>
          <Text style={[styles.dialogBody, { color: theme.textMuted }]}>
            {body}
          </Text>
          <View style={styles.dialogButtons}>
            <Pressable
              style={[styles.dialogButton, { borderColor: theme.border }]}
              onPress={onCancel}
              disabled={busy}
            >
              <Text style={[styles.dialogButtonText, { color: theme.text }]}>
                Cancel
              </Text>
            </Pressable>
            <Pressable
              style={[
                styles.dialogButton,
                styles.dialogButtonFilled,
                { backgroundColor: confirmColor, opacity: busy ? 0.6 : 1 },
              ]}
              onPress={onConfirm}
              disabled={busy}
            >
              <Text style={styles.dialogButtonFilledText}>{confirmLabel}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </AppModal>
  )
}

interface ResultSheetProps {
  visible: boolean
  tone: 'success' | 'danger'
  title: string
  body: string
  actionLabel: string
  onAction: () => void
  onClose: () => void
}

/** Bottom sheet shown after a post is approved or rejected. */
export function ModerationResultSheet({
  visible,
  tone,
  title,
  body,
  actionLabel,
  onAction,
  onClose,
}: ResultSheetProps) {
  const theme = useTheme()
  const isDanger = tone === 'danger'
  return (
    <Sheet visible={visible} onClose={onClose}>
      <View style={styles.resultWrap}>
        <View
          style={[
            styles.resultIcon,
            {
              backgroundColor: isDanger
                ? theme.dangerSoft
                : colors.light.semantic.successBg,
            },
          ]}
        >
          <Icon
            name={isDanger ? 'xmark.circle.fill' : 'checkmark.circle.fill'}
            size={30}
            tintColor={isDanger ? theme.danger : colors.light.semantic.success}
          />
        </View>
        <Text style={[styles.resultTitle, { color: theme.text }]}>{title}</Text>
        <Text style={[styles.resultBody, { color: theme.textMuted }]}>
          {body}
        </Text>
        <Pressable
          style={[styles.resultButton, { backgroundColor: theme.brandText }]}
          onPress={onAction}
        >
          <Text style={styles.resultButtonText}>{actionLabel}</Text>
        </Pressable>
      </View>
    </Sheet>
  )
}

const styles = StyleSheet.create({
  dialogWrap: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  dialog: {
    width: '100%',
    borderRadius: 20,
    padding: 20,
  },
  dialogIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  dialogTitle: {
    fontSize: 17,
    fontWeight: '500',
  },
  dialogBody: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
    marginBottom: 20,
  },
  dialogButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  dialogButton: {
    flex: 1,
    height: 44,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialogButtonFilled: {
    borderWidth: 0,
  },
  dialogButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  dialogButtonFilledText: {
    color: colors.light.neutral.white,
    fontSize: 15,
    fontWeight: '600',
  },
  resultWrap: {
    alignItems: 'center',
    paddingBottom: 8,
  },
  resultIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  resultTitle: {
    fontSize: 18,
    fontWeight: '500',
  },
  resultBody: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 20,
    paddingHorizontal: 12,
  },
  resultButton: {
    alignSelf: 'stretch',
    height: 52,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultButtonText: {
    color: colors.light.neutral.white,
    fontSize: 16,
    fontWeight: '600',
  },
})
