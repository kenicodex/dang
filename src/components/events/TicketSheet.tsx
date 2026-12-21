import { Pressable, StyleSheet, View } from 'react-native'
import { useTheme } from '@/hooks/use-theme'
import { Icon } from '@/components/ui/Icon'

import { Text } from '@/components/ui/Text'
import { Button } from '@/components/ui/Button'
import { colors } from '@/theme/colors'
import { shadows } from '@/theme/shadows'
import { ticketIdFor } from './events.data'
import type { Event } from '@/types/events'
import {
  eventStartDate,
  eventStartTime,
  eventIsVirtual,
} from '@/lib/events/eventView'
import { AppModal } from '@/components/ui/AppModal'

interface TicketSheetProps {
  visible: boolean
  onClose: () => void
  event: Event
  attendeeName: string
}

export function TicketSheet({
  visible,
  onClose,
  event,
  attendeeName,
}: TicketSheetProps) {
  const theme = useTheme()
  return (
    <AppModal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.card, { backgroundColor: theme.surface }]}>
          <Text style={styles.eyebrow}>Your Ticket</Text>
          <Text variant="h3" style={styles.title}>
            {event.title}
          </Text>

          <View
            style={[
              [styles.qrBox, { borderColor: theme.border }],
              { backgroundColor: theme.surfaceAlt },
              { backgroundColor: theme.surfaceAlt },
            ]}
          >
            <Icon name="qrcode" size={130} tintColor={theme.text} />
          </View>

          <View style={styles.stub}>
            <View
              style={[styles.dashedLine, { borderTopColor: theme.border }]}
            />
          </View>

          <View style={styles.detailsGrid}>
            <View style={styles.detailFull}>
              <Text style={[styles.detailLabel, { color: theme.textSoft }]}>
                Name
              </Text>
              <Text style={[styles.detailValue, { color: theme.text }]}>
                {attendeeName}
              </Text>
            </View>
            <View style={styles.detailsRow}>
              <View style={styles.detailHalf}>
                <Text style={[styles.detailLabel, { color: theme.textSoft }]}>
                  Date
                </Text>
                <Text style={[styles.detailValue, { color: theme.text }]}>
                  {eventStartDate(event)}
                </Text>
              </View>
              <View style={styles.detailHalf}>
                <Text style={[styles.detailLabel, { color: theme.textSoft }]}>
                  Time
                </Text>
                <Text style={[styles.detailValue, { color: theme.text }]}>
                  {eventStartTime(event)}
                </Text>
              </View>
            </View>
            <View style={styles.detailFull}>
              <Text style={[styles.detailLabel, { color: theme.textSoft }]}>
                Location
              </Text>
              <Text style={[styles.detailValue, { color: theme.text }]}>
                {eventIsVirtual(event) ? 'Virtual' : `${event.address}, NG`}
              </Text>
            </View>
          </View>

          <Text style={[styles.showAtCheckin, { color: theme.textSoft }]}>
            Show at check-in · {ticketIdFor(event.id)}
          </Text>

          <Button title="Close" onPress={onClose} style={styles.closeButton} />
        </View>
      </View>
    </AppModal>
  )
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    ...shadows.lg,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: colors.light.primary[500],
    marginBottom: 6,
  },
  title: {
    textAlign: 'center',
    marginBottom: 20,
  },
  qrBox: {
    width: 170,
    height: 170,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stub: {
    width: '100%',
    alignItems: 'center',
    marginVertical: 16,
  },
  dashedLine: {
    width: '100%',
    borderTopWidth: 1.5,
    borderStyle: 'dashed',
  },
  detailsGrid: {
    width: '100%',
    gap: 14,
    marginBottom: 16,
  },
  detailsRow: {
    flexDirection: 'row',
    gap: 14,
  },
  detailFull: {
    width: '100%',
  },
  detailHalf: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 12,
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  showAtCheckin: {
    fontSize: 12,
    marginBottom: 20,
  },
  closeButton: {
    width: '100%',
    borderRadius: 999,
  },
})
