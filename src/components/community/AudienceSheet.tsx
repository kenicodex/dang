import type { ReactNode } from 'react'
import { useTheme } from '@/hooks/use-theme'
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { Icon } from '@/components/ui/Icon'

import { Sheet } from '@/components/ui/Sheet'
import { Text } from '@/components/ui/Text'
import { colors } from '@/theme/colors'
import type { Space } from '@/api/services/spaces.service'

export const ALL_SISTERS = 'all-sisters'

interface AudienceSheetProps {
  visible: boolean
  onClose: () => void
  communities: Space[]
  selectedId: string
  onSelect: (id: string) => void
  isLoading?: boolean
  errorMessage?: string
  onRetry?: () => void
}

export function AudienceSheet({
  visible,
  onClose,
  communities,
  selectedId,
  onSelect,
  isLoading,
  errorMessage,
  onRetry,
}: AudienceSheetProps) {
  const theme = useTheme()
  return (
    <Sheet visible={visible} onClose={onClose} title="Choose audience">
      <AudienceRow
        selected={selectedId === ALL_SISTERS}
        onPress={() => onSelect(ALL_SISTERS)}
        icon={
          <View style={styles.allSistersIcon}>
            <Icon
              name="person.2.fill"
              size={18}
              tintColor={colors.light.primary[500]}
            />
          </View>
        }
        title="All Sisters"
      />

      <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
        My Communities
      </Text>
      {isLoading && (
        <Text
          variant="caption"
          style={[styles.stateText, { color: theme.textMuted }]}
        >
          Loading your communities…
        </Text>
      )}
      {!isLoading && errorMessage && (
        <View style={styles.stateBlock}>
          <Text
            variant="caption"
            style={[styles.stateText, { color: theme.textMuted }]}
          >
            {errorMessage}
          </Text>
          {onRetry && (
            <Pressable onPress={onRetry} hitSlop={8}>
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          )}
        </View>
      )}
      {!isLoading && !errorMessage && communities.length === 0 && (
        <Text
          variant="caption"
          style={[styles.stateText, { color: theme.textMuted }]}
        >
          You haven&apos;t joined any communities yet.
        </Text>
      )}
      <ScrollView
        keyboardShouldPersistTaps="handled"
        style={styles.list}
        showsVerticalScrollIndicator={false}
      >
        {communities.map((community) => (
          <AudienceRow
            key={community.id}
            selected={selectedId === community.id}
            onPress={() => onSelect(community.id)}
            icon={
              community.coverImageUrl ? (
                <Image
                  source={{ uri: community.coverImageUrl }}
                  style={styles.cover}
                />
              ) : (
                <View
                  style={[
                    styles.coverFallback,
                    { backgroundColor: theme.surfaceAlt },
                    { backgroundColor: theme.surfaceAlt },
                  ]}
                >
                  <Text style={styles.coverEmoji}>
                    {community.emoji || '👥'}
                  </Text>
                </View>
              )
            }
            title={community.name}
            subtitle={[
              `${(community.memberCount ?? 0).toLocaleString()} members`,
              community.category,
            ]
              .filter(Boolean)
              .join(', ')}
          />
        ))}
      </ScrollView>
    </Sheet>
  )
}

interface AudienceRowProps {
  icon: ReactNode
  title: string
  subtitle?: string
  selected: boolean
  onPress: () => void
}

function AudienceRow({
  icon,
  title,
  subtitle,
  selected,
  onPress,
}: AudienceRowProps) {
  const theme = useTheme()
  return (
    <Pressable style={styles.row} onPress={onPress}>
      {icon}
      <View style={styles.rowText}>
        <Text style={[styles.rowTitle, { color: theme.text }]}>{title}</Text>
        {subtitle && <Text variant="caption">{subtitle}</Text>}
      </View>
      <View
        style={[
          [styles.radio, { borderColor: theme.border }],
          selected && styles.radioSelected,
        ]}
      >
        {selected && <View style={styles.radioDot} />}
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  allSistersIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.light.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  cover: {
    width: 44,
    height: 44,
    borderRadius: 12,
  },
  coverFallback: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverEmoji: {
    fontSize: 20,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 4,
  },
  list: {
    maxHeight: 320,
  },
  stateBlock: {
    gap: 6,
    paddingVertical: 8,
  },
  stateText: {
    paddingVertical: 8,
  },
  retryText: {
    color: colors.light.primary[500],
    fontWeight: '700',
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: colors.light.primary[500],
  },
  radioDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.light.primary[500],
  },
})
