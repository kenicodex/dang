import { useTheme } from '@/hooks/use-theme'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { Icon } from '@/components/ui/Icon'

import { Text } from '@/components/ui/Text'
import { Button } from '@/components/ui/Button'
import { Sheet } from '@/components/ui/Sheet'
import { Badge } from '@/components/ui/Badge'
import type { SavedPaymentMethod } from './billing.data'
import { formatNaira, formatPlanDate } from './billing.data'
import { useCurrentPlan } from './useCurrentPlan'
import { useBillingStore, useUIStore } from '@/store'
import { colors } from '@/theme/colors'

interface RemovePaymentSheetProps {
  visible: boolean
  onClose: () => void
}

export function RemovePaymentSheet({
  visible,
  onClose,
}: RemovePaymentSheetProps) {
  const theme = useTheme()
  const removePaymentMethod = useBillingStore((s) => s.removePaymentMethod)
  const showToast = useUIStore((s) => s.showToast)
  const { plan: currentPlan } = useCurrentPlan()
  // No API endpoint yet.
  const savedMethod = null as SavedPaymentMethod | null

  const confirmRemoval = () => {
    removePaymentMethod()
    onClose()
    showToast('Payment plan removed.', 'info')
  }

  return (
    <Sheet visible={visible} onClose={onClose} snapPoint={520}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text variant="h2" style={styles.title}>
          Remove Payment Plan
        </Text>
        <Text style={[styles.description, { color: theme.textMuted }]}>
          This removes your saved recurring payment plan. Your subscription
          remains active until{' '}
          {currentPlan
            ? formatPlanDate(currentPlan.renewalDate)
            : 'the end of your billing period'}
          .
        </Text>

        {savedMethod && (
          <View style={styles.methodCard}>
            <View style={styles.methodRow}>
              <Text style={[styles.methodProvider, { color: theme.text }]}>
                {savedMethod.provider}
              </Text>
              <Badge label="Currently saved" tone="success" />
            </View>
            <Text style={[styles.methodMeta, { color: theme.textMuted }]}>
              •••• {savedMethod.last4}
              {currentPlan
                ? ` · ${currentPlan.name} · ${formatNaira(currentPlan.monthlyPrice)}/mo`
                : ''}
            </Text>
          </View>
        )}

        <View
          style={[styles.warningBox, { backgroundColor: theme.warningSoft }]}
        >
          <Icon
            name="exclamationmark.circle"
            size={16}
            tintColor={theme.warning}
          />
          <View style={styles.warningText}>
            <Text style={[styles.warningTitle, { color: theme.text }]}>
              Warning
            </Text>
            <Text style={[styles.warningBody, { color: theme.textAlt }]}>
              Your subscription will not renew automatically after removal.
            </Text>
          </View>
        </View>

        <Button
          title="Confirm Removal"
          onPress={confirmRemoval}
          style={[styles.removeButton, { backgroundColor: theme.dangerSoft }]}
          textStyle={[styles.removeButtonText, { color: theme.danger }]}
        />

        <Pressable style={styles.keepLink} onPress={onClose}>
          <Text style={[styles.keepLinkText, { color: theme.textMuted }]}>
            Keep my subscription
          </Text>
        </Pressable>
      </ScrollView>
    </Sheet>
  )
}

const styles = StyleSheet.create({
  title: {
    marginBottom: 6,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 20,
  },
  methodCard: {
    borderWidth: 1.5,
    borderColor: colors.light.primary[500],
    backgroundColor: colors.light.primary[50],
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  methodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  methodProvider: {
    fontSize: 15,
    fontWeight: '700',
  },
  methodMeta: {
    fontSize: 13,
  },
  warningBox: {
    flexDirection: 'row',
    gap: 10,
    borderRadius: 16,
    padding: 14,
    marginBottom: 24,
  },
  warningText: {
    flex: 1,
  },
  warningTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  warningBody: {
    fontSize: 13,
    lineHeight: 18,
  },
  removeButton: {
    borderRadius: 999,
  },
  removeButtonText: {},
  keepLink: {
    alignItems: 'center',
    paddingVertical: 14,
  },
  keepLinkText: {
    fontSize: 15,
    fontWeight: '600',
  },
})
