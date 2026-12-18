import { Image } from 'expo-image'
import { router, useLocalSearchParams } from 'expo-router'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useTicket } from '@/api/hooks'
import { ApiError } from '@/api/client'
import { Button } from '@/components/ui/Button'
import { LoadingState } from '@/components/ui/ContentState'
import { Icon } from '@/components/ui/Icon'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'

/** My ticket for an event. Shows the QR code the venue scans at the door. */
export default function TicketScreen() {
  const theme = useTheme()
  const params = useLocalSearchParams<{ ticketId?: string }>()
  const ticketId = params.ticketId ?? ''
  const ticketQuery = useTicket(ticketId)
  const ticket = ticketQuery.data
  // The QR payload is the ticket code; a full image URL is used if the API sends one.
  const qr = (ticket?.qrCode ?? ticket?.ticketCode) as string | undefined
  const qrIsImage = !!qr && /^https?:\/\//.test(qr)

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.bgAlt }]}
      edges={['top', 'bottom']}
    >
      <View style={styles.topBar}>
        <Pressable
          style={[styles.circleButton, { backgroundColor: theme.surface }]}
          onPress={() => router.back()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Icon name="chevron.left" size={18} tintColor={theme.text} />
        </Pressable>
        <Text variant="h3">My ticket</Text>
        <View style={styles.spacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {ticketQuery.isPending ? (
          <LoadingState variant="list" count={1} />
        ) : ticketQuery.isError ? (
          <Text style={[styles.message, { color: theme.textMuted }]}>
            {ticketQuery.error instanceof ApiError
              ? ticketQuery.error.message
              : "Couldn't load your ticket."}
          </Text>
        ) : (
          <View style={[styles.card, { backgroundColor: theme.surface }]}>
            {qrIsImage ? (
              <Image
                source={{ uri: qr }}
                style={styles.qr}
                contentFit="contain"
              />
            ) : qr ? (
              <Text selectable style={[styles.code, { color: theme.text }]}>
                {qr}
              </Text>
            ) : (
              <Text style={[styles.message, { color: theme.textMuted }]}>
                No QR code is available for this ticket yet.
              </Text>
            )}
            <Text style={[styles.status, { color: theme.textMuted }]}>
              Status: {String(ticket?.status ?? 'unknown')}
            </Text>
          </View>
        )}
        <Button title="Done" onPress={() => router.back()} />
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  circleButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spacer: {
    width: 36,
    height: 36,
  },
  content: {
    padding: 20,
    gap: 16,
  },
  card: {
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    gap: 16,
  },
  qr: {
    width: 240,
    height: 240,
  },
  code: {
    fontSize: 18,
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  status: {
    fontSize: 13,
  },
  message: {
    textAlign: 'center',
    fontSize: 14,
  },
})
