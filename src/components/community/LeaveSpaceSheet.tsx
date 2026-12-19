import { useTheme } from '@/hooks/use-theme'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { Icon } from '@/components/ui/Icon'

import { Sheet } from '@/components/ui/Sheet'
import { Text } from '@/components/ui/Text'
import { colors } from '@/theme/colors'

interface LeaveSpaceSheetProps {
  visible: boolean
  spaceName: string
  onClose: () => void
  onConfirmLeave: () => void
}

export function LeaveSpaceSheet({
  visible,
  spaceName,
  onClose,
  onConfirmLeave,
}: LeaveSpaceSheetProps) {
  const theme = useTheme()
  const [step, setStep] = useState<'options' | 'confirm'>('options')

  const handleClose = () => {
    onClose()
    setStep('options')
  }

  return (
    <Sheet visible={visible} onClose={handleClose}>
      {step === 'options' ? (
        <Pressable style={styles.optionRow} onPress={() => setStep('confirm')}>
          <Icon
            name="rectangle.portrait.and.arrow.right"
            size={18}
            tintColor={theme.danger}
          />
          <Text style={[styles.optionText, { color: theme.danger }]}>
            Exit this space
          </Text>
        </Pressable>
      ) : (
        <View>
          <Text style={[styles.confirmEyebrow, { color: theme.textSoft }]}>
            Are you sure you want to leave
          </Text>
          <Text variant="h2" style={styles.confirmSpaceName}>
            {spaceName}
          </Text>
          <Text style={[styles.confirmBody, { color: theme.textMuted }]}>
            You&rsquo;ll lose access to the space and will no longer be able to
            participate, but your previous posts will still be visible
          </Text>

          <Pressable
            style={[styles.exitButton, { backgroundColor: theme.danger }]}
            onPress={() => {
              onConfirmLeave()
              handleClose()
            }}
          >
            <Text style={styles.exitButtonText}>Exit this space</Text>
          </Pressable>
          <Pressable
            style={[styles.cancelButton, { borderColor: theme.border }]}
            onPress={handleClose}
          >
            <Text style={[styles.cancelButtonText, { color: theme.text }]}>
              Cancel
            </Text>
          </Pressable>
        </View>
      )}
    </Sheet>
  )
}

const styles = StyleSheet.create({
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 14,
  },
  optionText: {
    fontSize: 18,
    fontWeight: '500',
  },
  confirmEyebrow: {
    fontSize: 24,
    fontWeight: '400',
    lineHeight: 30,
  },
  confirmSpaceName: {
    marginTop: -4,
    marginBottom: 12,
  },
  confirmBody: {
    fontSize: 15,
    lineHeight: 21,
    marginBottom: 24,
  },
  exitButton: {
    paddingVertical: 18,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exitButtonText: {
    color: colors.light.neutral.white,
    fontWeight: '700',
    fontSize: 17,
  },
  cancelButton: {
    marginTop: 12,
    paddingVertical: 18,
    borderRadius: 999,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontWeight: '700',
    fontSize: 16,
  },
})
