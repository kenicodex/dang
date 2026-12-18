import type { ComponentProps } from 'react'
import { Icon } from '@/components/ui/Icon'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'
import { ticketStatusInfo, type TicketTone } from '@/lib/events/eventView'
import { colors } from '@/theme/colors'
import type { EventTicket } from '@/types/events'
import { router } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'

type IconName = ComponentProps<typeof Icon>['name']

const ICON: Record<TicketTone, IconName> = {
  success: 'checkmark',
  warning: 'clock',
  danger: 'exclamationmark.circle.fill',
  muted: 'xmark',
}

function TONE_COLOR(theme: {
  success: string
  warning: string
  danger: string
  textMuted: string
}): Record<TicketTone, string> {
  return {
    success: theme.success,
    warning: theme.warning,
    danger: theme.danger,
    muted: theme.textMuted,
  }
}

interface RsvpStatusCardProps {
  ticket: EventTicket
}

/** Shows whether the signed-in member has RSVP'd, with a link to their ticket. */
export function RsvpStatusCard({ ticket }: RsvpStatusCardProps) {
  const theme = useTheme()
  const info = ticketStatusInfo(ticket)
  const color = TONE_COLOR(theme)[info.tone]
  const showTicket = info.tone === 'success' || info.tone === 'warning'

  return (
    <View style={[styles.card, { backgroundColor: theme.surfaceAlt }]}>
      <Icon name={ICON[info.tone]} size={20} tintColor={color} />
      <View style={styles.text}>
        <Text style={[styles.label, { color }]}>{info.label}</Text>
        {ticket.ticketCode ? (
          <Text variant="caption" style={{ color: theme.textMuted }}>
            Ticket {ticket.ticketCode}
          </Text>
        ) : null}
      </View>
      {showTicket && (
        <Pressable
          onPress={() => router.push(`/(events)/ticket/${ticket.id}`)}
          accessibilityRole="button"
          accessibilityLabel="View my ticket"
          style={styles.action}
        >
          <Text style={styles.actionText}>View ticket</Text>
        </Pressable>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    marginBottom: 16,
  },
  text: { flex: 1, gap: 2 },
  label: { fontSize: 15, fontWeight: '700' },
  action: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.light.primary[500],
  },
  actionText: {
    color: colors.light.neutral.white,
    fontSize: 13,
    fontWeight: '600',
  },
})
