import { Pressable, StyleSheet, View } from 'react-native'
import { useTheme } from '@/hooks/use-theme'

import { Badge } from '@/components/ui/Badge'
import { Text } from '@/components/ui/Text'
import type { SupportRequest } from '@/types/support'
import { STATUS_META } from './support.data'

interface RequestCardProps {
  request: SupportRequest
  onPress?: () => void
}

export function RequestCard({ request, onPress }: RequestCardProps) {
  const theme = useTheme()
  const status = STATUS_META[request.status]

  return (
    <Pressable
      style={[
        styles.card,
        { backgroundColor: theme.surface },
        { backgroundColor: theme.surface },
      ]}
      onPress={onPress}
    >
      <View style={styles.topRow}>
        <Text
          style={[styles.id, { color: theme.textSoft }]}
          numberOfLines={1}
          ellipsizeMode="middle"
        >
          #{request.id}
        </Text>
        <View style={styles.badge}>
          <Badge label={status.label} tone={status.tone} />
        </View>
      </View>
      <Text style={[styles.subject, { color: theme.text }]} numberOfLines={1}>
        {request.subject}
      </Text>
      <Text
        style={[styles.message, { color: theme.textMuted }]}
        numberOfLines={2}
      >
        {request.message}
      </Text>
      <Text style={[styles.updated, { color: theme.textSoft }]}>
        {request.updatedLabel}
      </Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    padding: 16,
    gap: 4,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  id: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    marginRight: 8,
  },
  badge: {
    flexShrink: 0,
  },
  subject: {
    fontSize: 16,
    fontWeight: '700',
  },
  message: {
    fontSize: 13,
    lineHeight: 18,
  },
  updated: {
    fontSize: 12,
    marginTop: 6,
  },
})
