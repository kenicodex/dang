import { useTheme } from '@/hooks/use-theme'
import {
  PageError,
  PageLoading,
  PageNotFound,
} from '@/components/ui/PageStates'
import { useState } from 'react'
import { router, useLocalSearchParams } from 'expo-router'
import { Icon } from '@/components/ui/Icon'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Text } from '@/components/ui/Text'
import { Button } from '@/components/ui/Button'
import { useCancelTicket, useEvent } from '@/api/hooks'
import { ApiError } from '@/api/client'
import { useEventsStore, useUIStore } from '@/store'
import { colors } from '@/theme/colors'

const REASONS = [
  'Schedule conflict',
  "Can't attend in person",
  'Found a better event',
  'Personal emergency',
  'Other',
]

export default function CancelRSVPScreen() {
  const theme = useTheme()
  const { id } = useLocalSearchParams<{ id: string }>()
  const eventsQuery = useEvent(id)
  const event = eventsQuery.data
  const cancelRsvp = useEventsStore((s) => s.cancelRsvp)
  const ticketId = useEventsStore((s) => s.ticketIds[id])
  const cancelTicket = useCancelTicket()
  const showToast = useUIStore((s) => s.showToast)
  const [reason, setReason] = useState<string | null>(null)

  if (eventsQuery.isPending) return <PageLoading />
  if (eventsQuery.isError) {
    return <PageError onRetry={() => eventsQuery.refetch()} />
  }
  if (!event) {
    return (
      <PageNotFound
        title="Event not found"
        description="This event may have been cancelled or removed."
        browseHref="/(events)"
        browseLabel="Browse events"
      />
    )
  }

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
            styles.circleButton,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
          onPress={() => router.back()}
        >
          <Icon name="chevron.left" size={18} tintColor={theme.text} />
        </Pressable>
        <Text variant="h3" style={styles.headerTitle}>
          Cancel RSVP
        </Text>
        <View
          style={[
            styles.circleButton,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
        />
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[styles.warningBanner, { backgroundColor: theme.dangerSoft }]}
        >
          <Icon name="info.circle.fill" size={18} tintColor={theme.danger} />
          <View style={styles.warningTextWrap}>
            <Text style={[styles.warningTitle, { color: theme.danger }]}>
              Are you sure?
            </Text>
            <Text style={[styles.warningBody, { color: theme.text }]}>
              This will cancel your registration for {event.title}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.reasonCard,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
        >
          <Text style={[styles.reasonTitle, { color: theme.text }]}>
            Reason for Cancelling
          </Text>
          {REASONS.map((r) => {
            const selected = reason === r
            return (
              <Pressable
                key={r}
                style={styles.reasonRow}
                onPress={() => setReason(r)}
              >
                <View
                  style={[
                    [styles.radio, { borderColor: theme.border }],
                    selected && styles.radioSelected,
                  ]}
                >
                  {selected && <View style={styles.radioDot} />}
                </View>
                <Text style={[styles.reasonLabel, { color: theme.text }]}>
                  {r}
                </Text>
              </Pressable>
            )
          })}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title="Keep Registration"
          variant="outline"
          style={styles.keepButton}
          onPress={() => router.back()}
        />
        <Button
          title="✕ Confirm Cancel"
          disabled={!reason || cancelTicket.isPending}
          onPress={async () => {
            if (!ticketId) {
              showToast(
                "We can't find your ticket on this device. Please contact support to cancel.",
                'error',
              )
              return
            }
            try {
              await cancelTicket.mutateAsync({
                ticketId,
                reason: reason ?? 'Other',
              })
              cancelRsvp(event.id, reason ?? 'Other')
              router.replace('/(events)')
            } catch (err) {
              showToast(
                err instanceof ApiError
                  ? err.message
                  : 'Could not cancel your RSVP. Please try again.',
                'error',
              )
            }
          }}
          style={[styles.cancelButton, { backgroundColor: theme.danger }]}
          textStyle={styles.cancelButtonText}
        />
      </View>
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
  circleButton: {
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
    paddingBottom: 20,
  },
  warningBanner: {
    flexDirection: 'row',
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.3)',
    borderRadius: 16,
    padding: 14,
    marginBottom: 20,
  },
  warningTextWrap: {
    flex: 1,
  },
  warningTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 2,
  },
  warningBody: {
    fontSize: 13,
    lineHeight: 19,
  },
  reasonCard: {
    borderRadius: 18,
    padding: 16,
  },
  reasonTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 14,
  },
  reasonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.light.primary[50],
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 10,
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: colors.light.primary[500],
  },
  radioDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: colors.light.primary[500],
  },
  reasonLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  keepButton: {
    flex: 1,
    borderRadius: 999,
  },
  cancelButton: {
    flex: 1,
    borderRadius: 999,
  },
  cancelButtonText: {
    color: colors.light.neutral.white,
  },
})
