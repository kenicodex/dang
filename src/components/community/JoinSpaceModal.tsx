import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useTheme } from '@/hooks/use-theme'
import { Icon } from '@/components/ui/Icon'
import { GlassView } from '@/components/ui/GlassView'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Text } from '@/components/ui/Text'
import { Button } from '@/components/ui/Button'
import { colors } from '@/theme/colors'
import type { Space } from '@/api/services/spaces.service'
import { CATEGORY_STYLE } from './spaces.data'
import { AppModal } from '@/components/ui/AppModal'

const PERKS = [
  'Participate in discussions',
  'Create posts and reply to members',
  'Receive updates from this Space',
]

interface JoinSpaceModalProps {
  visible: boolean
  space: Space | null
  onClose: () => void
  onAgree: () => void
  loading?: boolean
}

export function JoinSpaceModal({
  visible,
  space,
  onClose,
  onAgree,
  loading = false,
}: JoinSpaceModalProps) {
  const theme = useTheme()
  if (!space) return null
  const dotColor =
    CATEGORY_STYLE[space.category ?? '']?.gradient[1] ??
    colors.light.primary[500]
  const guidelines = (space.guidelines ?? '')
    .split('.')
    .map((rule) => rule.trim())
    .filter(Boolean)

  return (
    <AppModal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <SafeAreaView
        style={[
          styles.safeArea,
          { backgroundColor: theme.surfaceAlt },
          { backgroundColor: theme.surfaceAlt },
        ]}
        edges={['top', 'bottom']}
      >
        <GlassView style={styles.closeButtonGlass} glassEffectStyle="regular">
          <Pressable style={styles.closeButton} onPress={onClose} hitSlop={12}>
            <Icon name="xmark" size={16} tintColor={theme.text} />
          </Pressable>
        </GlassView>

        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <Text style={[styles.eyebrow, { color: theme.textSoft }]}>
            Review and agree to the rules for
          </Text>
          <Text variant="h2" style={styles.spaceName}>
            {space.name}
          </Text>

          <View style={styles.categoryRow}>
            <View style={[styles.dot, { backgroundColor: dotColor }]} />
            <Text style={[styles.categoryText, { color: theme.textMuted }]}>
              {space.category}
            </Text>
          </View>

          <Text style={[styles.description, { color: theme.textAlt }]}>
            {space.description}
          </Text>

          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface },
              { backgroundColor: theme.surface },
            ]}
          >
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              By joining you&rsquo;ll be able to
            </Text>
            {PERKS.map((perk) => (
              <View key={perk} style={styles.row}>
                <View style={styles.checkBubble}>
                  <Icon
                    name="checkmark"
                    size={11}
                    tintColor={colors.light.primary[600]}
                    weight="bold"
                  />
                </View>
                <Text style={[styles.rowText, { color: theme.textAlt }]}>
                  {perk}
                </Text>
              </View>
            ))}
          </View>

          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface },
              { backgroundColor: theme.surface },
            ]}
          >
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              Space Guidelines
            </Text>
            {guidelines.map((rule, i) => (
              <View key={rule} style={styles.row}>
                <View style={styles.numberBubble}>
                  <Text style={styles.numberText}>{i + 1}</Text>
                </View>
                <Text style={[styles.rowText, { color: theme.textAlt }]}>
                  {rule}
                </Text>
              </View>
            ))}
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <Button
            title="Agree & Join"
            onPress={onAgree}
            loading={loading}
            disabled={loading}
            style={styles.agreeButton}
          />
        </View>
      </SafeAreaView>
    </AppModal>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  closeButtonGlass: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.5)',
    marginLeft: 20,
    marginTop: 16,
  },
  closeButton: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
    gap: 16,
  },
  eyebrow: {
    fontSize: 20,
    fontWeight: '600',
    lineHeight: 26,
  },
  spaceName: {
    marginTop: -4,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '600',
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
  },
  card: {
    borderRadius: 18,
    padding: 16,
    gap: 14,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '500',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  checkBubble: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.light.primary[100],
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  numberBubble: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.light.primary[100],
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  numberText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.light.primary[600],
  },
  rowText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
  },
  agreeButton: {
    borderRadius: 999,
    backgroundColor: colors.light.primary[500],
  },
})
