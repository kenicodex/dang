import { PageNotFound } from '@/components/ui/PageStates'
import { useTheme } from '@/hooks/use-theme'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Image } from 'expo-image'
import { Icon } from '@/components/ui/Icon'
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Text } from '@/components/ui/Text'
import { GlassView } from '@/components/ui/GlassView'
import {
  formatNaira,
  discountPercent,
} from '@/components/commerce/lifestyle.data'
import { purchaseUrlOf } from '@/components/commerce/perks.mappers'
import { useMemberDrops, usePurchaseLink } from '@/api/hooks/perks.hooks'
import { useCountdown } from '@/hooks/use-countdown'
import { useUIStore } from '@/store'
import { colors } from '@/theme/colors'
import { shadows } from '@/theme/shadows'
import type { TesterStatus } from '@/types/commerce'

const teaserCopy = (
  dropId: string,
): Record<TesterStatus, { text: string; href: string | null }> => ({
  none: {
    text: 'Prefer to try it free first? Apply to become a tester →',
    href: `/(lifestyle)/tester/apply?dropId=${dropId}`,
  },
  pending: {
    text: 'Your tester application is under review →',
    href: `/(lifestyle)/tester/pending?dropId=${dropId}`,
  },
  selected: {
    text: "You're testing this set — share your feedback →",
    href: `/(lifestyle)/tester/feedback?dropId=${dropId}`,
  },
  rejected: {
    text: 'Not picked this round — see what boosts your chances →',
    href: `/(lifestyle)/tester/rejected?dropId=${dropId}`,
  },
  completed: {
    text: 'Thanks for testing this set! ✅',
    href: null,
  },
})

const NO_DROP_TARGET = new Date(0)

function CountdownUnit({ value, label }: { value: number; label: string }) {
  const theme = useTheme()
  return (
    <View style={styles.countdownUnit}>
      <Text style={styles.countdownValue}>
        {String(value).padStart(2, '0')}
      </Text>
      <Text style={[styles.countdownUnitLabel, { color: theme.textMuted }]}>
        {label}
      </Text>
    </View>
  )
}

export default function DropDetailScreen() {
  const theme = useTheme()
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const showToast = useUIStore((s) => s.showToast)
  const drops = useMemberDrops()
  const drop = drops.data?.find((d) => d.id === id)
  const purchase = usePurchaseLink(id, !!drop)
  const testerStatus = drop?.testerStatus ?? 'none'
  const { hours, minutes, seconds } = useCountdown(
    drop?.closesAt ?? NO_DROP_TARGET,
  )

  if (!drop && drops.isLoading) {
    return <View style={[styles.safeArea, { backgroundColor: theme.bg }]} />
  }

  if (!drop) {
    return (
      <PageNotFound
        title="Drop not found"
        description="This drop may have ended or been removed."
      />
    )
  }

  const teaser = teaserCopy(id)[testerStatus]
  const pct = discountPercent(drop.price ?? 0, drop.compareAtPrice)
  const openShop = () => {
    const url = purchaseUrlOf(purchase.data) ?? drop.productUrl
    if (!url) {
      showToast('Shop link is not available yet.', 'info')
      return
    }
    Linking.openURL(url).catch(() =>
      showToast('Could not open the shop.', 'error'),
    )
  }

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: theme.bg },
        { backgroundColor: theme.bg },
      ]}
      edges={['bottom']}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.hero,
            { backgroundColor: theme.surfaceAlt },
            { backgroundColor: theme.surfaceAlt },
          ]}
        >
          <Image
            source={{ uri: drop.coverUrl }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
          />
          <SafeAreaView edges={['top']} style={styles.heroBar}>
            <GlassView
              style={styles.circleButtonGlass}
              radius="full"
              glassEffectStyle="clear"
              isInteractive
            >
              <Pressable
                style={styles.circleButtonInner}
                onPress={() => router.back()}
              >
                <Icon
                  name="chevron.left"
                  size={18}
                  tintColor={colors.light.neutral.white}
                />
              </Pressable>
            </GlassView>
          </SafeAreaView>
          <View style={styles.membersOnlyBadge}>
            <Icon
              name="lock.fill"
              size={11}
              tintColor={colors.light.neutral.white}
            />
            <Text style={styles.membersOnlyText}>members only</Text>
          </View>
        </View>

        <View style={styles.body}>
          <Text variant="h1" style={styles.name}>
            {drop.title}
          </Text>

          <View style={styles.priceRow}>
            <Text style={[styles.price, { color: theme.text }]}>
              {drop.price === undefined ? '' : formatNaira(drop.price)}
            </Text>
            {drop.compareAtPrice !== undefined && (
              <Text style={[styles.priceStrike, { color: theme.textSoft }]}>
                {formatNaira(drop.compareAtPrice)}
              </Text>
            )}
            {pct > 0 && (
              <Text style={[styles.savePct, { color: theme.success }]}>
                SAVE {pct}%
              </Text>
            )}
          </View>

          <Text style={[styles.description, { color: theme.textAlt }]}>
            {drop.description}
          </Text>

          <View style={styles.countdownCard}>
            <Text style={styles.countdownLabel}>
              YOUR EARLY WINDOW CLOSES IN
            </Text>
            <View style={styles.countdownRow}>
              <CountdownUnit value={hours} label="hrs" />
              <Text style={styles.countdownColon}>:</Text>
              <CountdownUnit value={minutes} label="min" />
              <Text style={styles.countdownColon}>:</Text>
              <CountdownUnit value={seconds} label="sec" />
            </View>
          </View>

          <Pressable style={styles.shopButton} onPress={openShop}>
            <Text style={styles.shopButtonText}>Shop this drop</Text>
            <Icon
              name="arrow.right"
              size={16}
              tintColor={colors.light.neutral.white}
            />
          </Pressable>

          <Pressable
            style={styles.teaserRow}
            disabled={!teaser.href}
            onPress={() => teaser.href && router.push(teaser.href as any)}
          >
            <Text style={[styles.teaserText, { color: theme.textAlt }]}>
              {teaser.text.split(' Apply to become')[0]}
              {teaser.href && teaser.text.includes(' Apply to become') ? (
                <Text style={[styles.teaserAction, { color: theme.brandText }]}>
                  {' Apply to become' +
                    teaser.text.split(' Apply to become')[1]}
                </Text>
              ) : null}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  hero: {
    height: 380,
  },
  heroBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
  },
  circleButtonGlass: {
    width: 36,
    height: 36,
  },
  circleButtonInner: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  membersOnlyBadge: {
    position: 'absolute',
    left: 20,
    bottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  membersOnlyText: {
    color: colors.light.neutral.white,
    fontSize: 12,
    fontWeight: '600',
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 32,
  },
  name: {
    fontSize: 27,
    marginBottom: 12,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  price: {
    fontSize: 20,
    fontWeight: '800',
  },
  priceStrike: {
    fontSize: 15,
    textDecorationLine: 'line-through',
  },
  savePct: {
    fontSize: 13,
    fontWeight: '700',
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 20,
  },
  countdownCard: {
    backgroundColor: colors.light.primary[50],
    borderWidth: 1,
    borderColor: colors.light.primary[100],
    borderRadius: 20,
    paddingVertical: 18,
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  countdownLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.light.primary[600],
    textAlign: 'center',
    marginBottom: 12,
  },
  countdownRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    gap: 10,
  },
  countdownUnit: {
    alignItems: 'center',
    minWidth: 48,
  },
  countdownValue: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.light.primary[700],
  },
  countdownUnitLabel: {
    fontSize: 11,
    marginTop: 2,
  },
  countdownColon: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.light.primary[200],
    marginTop: 2,
  },
  shopButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.light.primary[500],
    borderRadius: 999,
    paddingVertical: 16,
    ...shadows.sm,
  },
  shopButtonText: {
    color: colors.light.neutral.white,
    fontSize: 16,
    fontWeight: '700',
  },
  teaserRow: {
    marginTop: 16,
    alignItems: 'center',
  },
  teaserText: {
    fontSize: 14,
    textAlign: 'center',
  },
  teaserAction: {
    fontWeight: '700',
  },
})
