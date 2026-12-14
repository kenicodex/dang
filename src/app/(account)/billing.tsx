import { LoadingState } from '@/components/ui/ContentState'
import { useTheme } from '@/hooks/use-theme'
import { useState } from 'react'
import { useRouter } from 'expo-router'
import { Icon } from '@/components/ui/Icon'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Text } from '@/components/ui/Text'
import { Badge } from '@/components/ui/Badge'
import {
  RemovePaymentSheet,
  formatMoney,
  formatNaira,
  formatPlanDate,
  invoiceDate,
  paymentToInvoice,
  invoiceDescription,
  useCurrentPlan,
} from '@/components/account'
import type { SavedPaymentMethod } from '@/components/account'
import { usePayments } from '@/api/hooks/subscriptions.hooks'
import { useBillingStore } from '@/store'
import { colors } from '@/theme/colors'
import { shadows } from '@/theme/shadows'
import { EmptyState } from '@/components/ui/EmptyState'
import { usePullToRefresh } from '@/hooks/usePullToRefresh'

export default function BillingScreen() {
  const theme = useTheme()
  const { refreshControl } = usePullToRefresh()
  const router = useRouter()
  const paymentMethodRemoved = useBillingStore((s) => s.paymentMethodRemoved)
  const [removeVisible, setRemoveVisible] = useState(false)
  const { plan: currentPlan } = useCurrentPlan()
  const { data: payments, isLoading: invoicesLoading } = usePayments()
  const invoices = (payments ?? []).slice(0, 3).map(paymentToInvoice)
  // No API endpoint yet.
  const savedMethod = null as SavedPaymentMethod | null

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: theme.bgAlt },
        { backgroundColor: theme.bgAlt },
      ]}
      edges={['top', 'bottom']}
    >
      <View style={styles.header}>
        <Pressable
          style={[
            styles.iconButton,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
          onPress={() => router.back()}
        >
          <Icon name="chevron.left" size={18} tintColor={theme.text} />
        </Pressable>
        <Text variant="h3" style={styles.headerTitle}>
          Manage Billing
        </Text>
        <View
          style={[
            styles.iconButton,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
        />
      </View>

      <ScrollView
        refreshControl={refreshControl}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text variant="label" style={styles.sectionLabel}>
          Payment method
        </Text>
        {paymentMethodRemoved || !savedMethod ? (
          <View
            style={[
              styles.emptyMethodCard,
              { backgroundColor: theme.surfaceAlt },
              { backgroundColor: theme.surfaceAlt },
            ]}
          >
            <EmptyState compact title="No payment method saved" />
          </View>
        ) : (
          <View
            style={[
              styles.methodCard,
              { backgroundColor: theme.surface },
              { backgroundColor: theme.surface },
            ]}
          >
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
            <Pressable
              style={styles.removeLink}
              onPress={() => setRemoveVisible(true)}
            >
              <Text style={[styles.removeLinkText, { color: theme.danger }]}>
                Remove payment plan
              </Text>
            </Pressable>
          </View>
        )}

        <View style={styles.historyHeaderRow}>
          <Text variant="label" style={styles.sectionLabelInline}>
            Payment history
          </Text>
          <Pressable
            onPress={() => router.push('/(account)/payment-history')}
            hitSlop={8}
          >
            <Text style={styles.viewAllLink}>View full history</Text>
          </Pressable>
        </View>
        <View style={styles.historyList}>
          {invoicesLoading && <LoadingState variant="list" count={3} />}
          {invoices.map((item) => (
            <View
              key={item.id}
              style={[
                styles.historyRow,
                { backgroundColor: theme.surface },
                { backgroundColor: theme.surface },
              ]}
            >
              <View style={styles.historyIcon}>
                <Icon
                  name="receipt"
                  size={16}
                  tintColor={colors.light.primary[500]}
                />
              </View>
              <View style={styles.historyInfo}>
                <Text
                  style={[styles.historyDescription, { color: theme.text }]}
                >
                  {invoiceDescription(item)}
                </Text>
                <Text style={[styles.historyDate, { color: theme.textMuted }]}>
                  {formatPlanDate(invoiceDate(item))}
                </Text>
              </View>
              <View style={styles.historyAmountWrap}>
                <Text style={[styles.historyAmount, { color: theme.text }]}>
                  {formatMoney(item.amount, item.currency)}
                </Text>
                <Badge
                  label={item.status === 'paid' ? 'Paid' : 'Refunded'}
                  tone={item.status === 'paid' ? 'success' : 'warning'}
                />
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      <RemovePaymentSheet
        visible={removeVisible}
        onClose={() => setRemoveVisible(false)}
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
    paddingBottom: 12,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  sectionLabel: {
    marginTop: 20,
    marginBottom: 12,
  },
  historyHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
    marginBottom: 12,
  },
  sectionLabelInline: {
    marginTop: 0,
    marginBottom: 0,
  },
  viewAllLink: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.light.primary[500],
  },
  methodCard: {
    borderWidth: 1.5,
    borderColor: colors.light.primary[100],
    borderRadius: 18,
    padding: 16,
    ...shadows.sm,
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
  removeLink: {
    marginTop: 12,
  },
  removeLinkText: {
    fontSize: 13,
    fontWeight: '700',
  },
  emptyMethodCard: {
    borderRadius: 18,
    padding: 20,
    alignItems: 'center',
  },
  emptyMethodText: {
    fontSize: 14,
  },
  historyList: {
    gap: 10,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    padding: 14,
    ...shadows.sm,
  },
  historyIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.light.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyInfo: {
    flex: 1,
  },
  historyDescription: {
    fontSize: 14,
    fontWeight: '600',
  },
  historyDate: {
    fontSize: 12,
    marginTop: 2,
  },
  historyAmountWrap: {
    alignItems: 'flex-end',
    gap: 4,
  },
  historyAmount: {
    fontSize: 14,
    fontWeight: '700',
  },
})
