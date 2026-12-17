import { BackButton } from '@/components/ui/BackButton'
import { useTheme } from '@/hooks/use-theme'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { Icon } from '@/components/ui/Icon'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Avatar } from '@/components/ui/Avatar'
import { Text } from '@/components/ui/Text'
import { findDrop, findProduct, formatNaira } from '@/components/commerce'
import { useCountdown } from '@/hooks/use-countdown'
import { useAuthStore, useLifestyleStore, useUIStore } from '@/store'
import { colors } from '@/theme/colors'
import { shadows } from '@/theme/shadows'
import type { TesterStatus } from '@/types/commerce'
import { initialsOf } from '@/lib/initials'

const NO_DROP_TARGET = new Date(0)

function testerCardHref(status: TesterStatus, dropId: string): string {
  const query = `?dropId=${dropId}`
  switch (status) {
    case 'none':
      return `/(lifestyle)/tester/apply${query}`
    case 'pending':
      return `/(lifestyle)/tester/pending${query}`
    case 'selected':
      return `/(lifestyle)/tester/selected${query}`
    case 'rejected':
      return `/(lifestyle)/tester/rejected${query}`
    case 'completed':
      return `/(lifestyle)/tester/feedback${query}`
  }
}

function formatCountdown(hours: number, minutes: number, seconds: number) {
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export default function LifestyleScreen() {
  const theme = useTheme()
  const router = useRouter()
  const user = useAuthStore((s) => s.user)
  const firstName = user?.displayName?.split(' ')[0] ?? ''
  const openDrawer = useUIStore((s) => s.openDrawer)
  const drop = findDrop()
  const product = findProduct()
  const dropId = drop?.id ?? ''
  const testerStatus = useLifestyleStore(
    (s) => s.testerStatus[dropId] ?? 'none',
  )
  const { hours, minutes, seconds } = useCountdown(
    drop?.publicStartsAt ?? NO_DROP_TARGET,
  )

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: theme.bgAlt },
        { backgroundColor: theme.bgAlt },
      ]}
      edges={['top']}
    >
      <View style={styles.header}>
        <BackButton />
        <Pressable onPress={openDrawer} hitSlop={8}>
          <Avatar
            uri={user?.avatarUrl}
            initials={initialsOf(firstName)}
            size="md"
          />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.text }]}>
          Dang Lifestyle
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          style={styles.perkBanner}
          accessibilityRole="button"
          onPress={() => router.push(`/(lifestyle)/drop/${dropId}`)}
        >
          <LinearGradient
            colors={[
              'rgba(15,23,42,0.8)',
              'rgba(15,23,42,0.35)',
              'rgba(15,23,42,0)',
            ]}
            start={{ x: 0, y: 1 }}
            end={{ x: 0.9, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.perkBadge}>
            <Icon
              name="checkmark.seal.fill"
              size={12}
              tintColor={colors.light.neutral.white}
            />
            <Text style={styles.perkBadgeText}>Member perk</Text>
          </View>
          <Text style={styles.perkTitle}>10% off,{'\n'}always on</Text>
          <Text style={styles.perkSubtitle}>
            Your discount is applied automatically at checkout.
          </Text>
        </Pressable>

        <Text variant="label" style={styles.sectionLabel}>
          Happening now
        </Text>

        {drop && product && (
          <Pressable
            style={[
              styles.dropCard,
              { backgroundColor: theme.surface },
              { backgroundColor: theme.surface },
            ]}
            onPress={() => router.push(`/(lifestyle)/drop/${dropId}`)}
          >
            <View style={styles.dropImageWrap}>
              <Image
                source={{ uri: drop.coverUrl }}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
              />
              <View style={styles.membersOnlyBadge}>
                <Icon
                  name="lock.fill"
                  size={10}
                  tintColor={colors.light.neutral.white}
                />
                <Text style={styles.membersOnlyText}>members only</Text>
              </View>
              <View style={styles.countdownPill}>
                <Text style={styles.countdownText}>
                  {formatCountdown(hours, minutes, seconds)} left
                </Text>
              </View>
            </View>

            <View style={styles.dropBody}>
              <Text style={[styles.dropName, { color: theme.text }]}>
                {product.name}
              </Text>
              <View style={styles.dropPriceRow}>
                <Text style={[styles.dropPrice, { color: theme.text }]}>
                  {formatNaira(product.price)}
                </Text>
                {!!product.compareAtPrice && (
                  <Text
                    style={[styles.dropPriceStrike, { color: theme.textSoft }]}
                  >
                    {formatNaira(product.compareAtPrice)}
                  </Text>
                )}
              </View>
              <View style={styles.dropLinkRow}>
                <Text style={styles.dropLinkText}>Early access drop</Text>
                <Icon
                  name="arrow.right"
                  size={12}
                  tintColor={colors.light.primary[500]}
                />
              </View>
            </View>
          </Pressable>
        )}

        <Text variant="label" style={styles.sectionLabel}>
          More
        </Text>

        <View style={styles.moreRow}>
          <Pressable
            style={[styles.moreCard, styles.moreCardPurple]}
            onPress={() => router.push(`/(lifestyle)/drop/${dropId}`)}
          >
            <View
              style={[styles.moreIconBadge, { backgroundColor: theme.surface }]}
            >
              <Text style={styles.moreIconEmoji}>🛍️</Text>
            </View>
            <View>
              <Text style={[styles.moreCardTitle, styles.tileBlack]}>
                Shop now
              </Text>
              <View style={styles.moreCardFooterRow}>
                <Text style={styles.moreCardSubtitlePurple}>
                  Discount already on
                </Text>
                <Icon
                  name="arrow.right"
                  size={11}
                  tintColor={colors.light.primary[600]}
                />
              </View>
            </View>
          </Pressable>

          <Pressable
            style={[styles.moreCard, styles.moreCardGreen]}
            onPress={() =>
              router.push(testerCardHref(testerStatus, dropId) as any)
            }
          >
            <View
              style={[styles.moreIconBadge, { backgroundColor: theme.surface }]}
            >
              <Text style={styles.moreIconEmoji}>🧪</Text>
            </View>
            <View style={styles.moreCardTitleRow}>
              <Text style={[styles.moreCardTitle, styles.tileBlack]}>
                Become{'\n'}a tester
              </Text>
              <Icon
                name="arrow.right"
                size={14}
                tintColor={colors.light.tertiary[600]}
              />
            </View>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 24,
    fontWeight: '600',
  },
  headerSpacer: {
    width: 44,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 120,
  },
  perkBanner: {
    height: 220,
    borderRadius: 24,
    overflow: 'hidden',
    padding: 20,
    justifyContent: 'flex-end',
    ...shadows.sm,
  },
  perkBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 14,
  },
  perkBadgeText: {
    color: colors.light.neutral.white,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  perkTitle: {
    color: colors.light.neutral.white,
    fontSize: 30,
    fontWeight: '800',
    lineHeight: 34,
    marginBottom: 8,
  },
  perkSubtitle: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 14,
    lineHeight: 20,
    maxWidth: '70%',
  },
  sectionLabel: {
    marginTop: 28,
    marginBottom: 12,
  },
  dropCard: {
    borderRadius: 24,
    overflow: 'hidden',
    ...shadows.sm,
  },
  dropImageWrap: {
    height: 170,
    padding: 14,
  },
  membersOnlyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  membersOnlyText: {
    color: colors.light.neutral.white,
    fontSize: 11,
    fontWeight: '600',
  },
  countdownPill: {
    position: 'absolute',
    right: 14,
    top: '48%',
    backgroundColor: '#FBE1D3',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  countdownText: {
    color: '#B5482D',
    fontSize: 13,
    fontWeight: '700',
  },
  dropBody: {
    padding: 18,
  },
  dropName: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 8,
  },
  dropPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  dropPrice: {
    fontSize: 17,
    fontWeight: '800',
  },
  dropPriceStrike: {
    fontSize: 14,
    textDecorationLine: 'line-through',
  },
  dropLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dropLinkText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.light.primary[500],
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  moreRow: {
    flexDirection: 'row',
    gap: 12,
  },
  moreCard: {
    flex: 1,
    minHeight: 150,
    borderRadius: 24,
    padding: 16,
    justifyContent: 'space-between',
  },
  moreCardPurple: {
    backgroundColor: colors.light.primary[100],
  },
  // These tiles keep light backgrounds in dark mode, so their text stays black.
  tileBlack: {
    color: colors.light.text,
  },
  moreCardGreen: {
    backgroundColor: colors.light.tertiary[50],
  },
  moreIconBadge: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreIconEmoji: {
    fontSize: 18,
  },
  moreCardTitle: {
    fontSize: 20,
    fontWeight: '800',
    lineHeight: 24,
  },
  moreCardTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
  },
  moreCardFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
  },
  moreCardSubtitlePurple: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.light.primary[600],
  },
})
