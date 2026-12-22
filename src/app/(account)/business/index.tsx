import { useMemo, useState } from 'react'
import {
  Dimensions,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native'
import { router } from 'expo-router'
import { LinearGradient } from 'expo-linear-gradient'
import { SafeAreaView } from 'react-native-safe-area-context'

import { ApiError } from '@/api/client'
import {
  useArchiveBusiness,
  useDeleteBusiness,
  useMyBusinesses,
} from '@/api/hooks/directory.hooks'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Sheet } from '@/components/ui/Sheet'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'
import { useUIStore } from '@/store/useUIStore'
import type { DirectoryBusiness } from '@/types/directory'
import { initialsOf } from '@/lib/initials'

const CARD_GRADIENT = ['#832388', '#932883', '#A32E7E'] as const
// With several cards, the next card peeks in on the right. A single card fills the content width.
const CARD_WIDTH = Dimensions.get('window').width - 56
const FULL_CARD_WIDTH = Dimensions.get('window').width - 40

/** Card background: a left-to-right gradient with two soft white circles. */
function CardBackground() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient
        colors={CARD_GRADIENT}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.cardCircleTop} />
      <View style={styles.cardCircleBottom}>
        <LinearGradient
          colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.85, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </View>
    </View>
  )
}

type SheetStep = 'actions' | 'archive' | 'archived' | 'delete' | 'deleted'

function errorText(err: unknown, fallback: string) {
  return err instanceof ApiError ? err.message : fallback
}

export default function BusinessCardScreen() {
  const theme = useTheme()
  const showToast = useUIStore((s) => s.showToast)
  const {
    data: businesses = [],
    isPending,
    isError,
    refetch,
  } = useMyBusinesses()
  const archiveMutation = useArchiveBusiness()
  const deleteMutation = useDeleteBusiness()

  const active = useMemo(
    () => businesses.filter((b) => !b.archived),
    [businesses],
  )
  const archivedCount = businesses.length - active.length

  const [index, setIndex] = useState(0)
  const cardWidth = active.length > 1 ? CARD_WIDTH : FULL_CARD_WIDTH
  const [sheetOpen, setSheetOpen] = useState(false)
  const [step, setStep] = useState<SheetStep>('actions')
  const current: DirectoryBusiness | undefined = active[index]

  const openSheet = () => {
    setStep('actions')
    setSheetOpen(true)
  }
  const closeSheet = () => setSheetOpen(false)

  const confirmArchive = async () => {
    if (!current) return
    try {
      await archiveMutation.mutateAsync({ id: current.id, archived: true })
      setStep('archived')
    } catch (err) {
      showToast(errorText(err, 'Could not archive this business.'), 'error')
    }
  }

  const confirmDelete = async () => {
    if (!current) return
    try {
      await deleteMutation.mutateAsync(current.id)
      setStep('deleted')
    } catch (err) {
      showToast(errorText(err, 'Could not delete this business.'), 'error')
    }
  }

  const afterResult = () => {
    setSheetOpen(false)
    setIndex(0)
  }

  const contacts = current
    ? [
        current.whatsapp && {
          key: 'whatsapp',
          emoji: '💬',
          label: 'Whatsapp',
          value: current.whatsapp,
          url: `https://wa.me/${current.whatsapp.replace(/\D/g, '')}`,
        },
        current.instagram && {
          key: 'instagram',
          emoji: '📸',
          label: 'Instagram',
          value: `@${current.instagram.replace(/^@/, '')}`,
          url: `https://instagram.com/${current.instagram.replace(/^@/, '')}`,
        },
        current.websiteUrl && {
          key: 'website',
          emoji: '🌐',
          label: 'Website',
          value: current.websiteUrl.replace(/^https?:\/\//, ''),
          url: current.websiteUrl,
        },
        current.email && {
          key: 'email',
          emoji: '✉️',
          label: 'Email',
          value: current.email,
          url: `mailto:${current.email}`,
        },
      ].filter(Boolean)
    : []

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.bgAlt }]}
      edges={['top']}
    >
      <View style={styles.header}>
        <Pressable
          style={[styles.roundButton, { backgroundColor: theme.surface }]}
          onPress={() => router.back()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Icon name="chevron.left" size={16} tintColor={theme.text} />
        </Pressable>
        <Text variant="h3">Business Card</Text>
        {current ? (
          <Pressable
            style={[styles.roundButton, { backgroundColor: theme.surface }]}
            onPress={openSheet}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Business options"
          >
            <Icon name="ellipsis" size={16} tintColor={theme.text} />
          </Pressable>
        ) : (
          <View style={styles.roundButtonSpacer} />
        )}
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {isError && (
          <View style={styles.center}>
            <Text style={{ color: theme.textMuted }}>
              Couldn&apos;t load your business.
            </Text>
            <Button
              title="Try again"
              onPress={() => void refetch()}
              size="sm"
            />
          </View>
        )}

        {!isError && !isPending && active.length === 0 && (
          <View style={styles.center}>
            <Text variant="h3">No business card yet</Text>
            <Text style={[styles.muted, { color: theme.textMuted }]}>
              Add your business to show a card and list it in the directory.
            </Text>
            <Button
              title="Add your business"
              onPress={() => router.push('/(account)/business/form')}
              size="sm"
            />
          </View>
        )}

        {active.length > 0 && (
          <>
            <ScrollView
              horizontal
              scrollEnabled={active.length > 1}
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              snapToInterval={cardWidth + 12}
              decelerationRate="fast"
              contentContainerStyle={styles.carousel}
              onMomentumScrollEnd={(e) =>
                setIndex(
                  Math.round(e.nativeEvent.contentOffset.x / (cardWidth + 12)),
                )
              }
            >
              {active.map((business) => (
                <View
                  key={business.id}
                  style={[styles.card, { width: cardWidth }]}
                >
                  <CardBackground />
                  <Text style={styles.brand}>Dang!</Text>
                  <View style={styles.cardTop}>
                    <View style={styles.logo}>
                      <Text style={styles.logoText}>
                        {initialsOf(business.name)}
                      </Text>
                    </View>
                    <View style={styles.cardNames}>
                      <Text style={styles.cardName}>{business.name}</Text>
                      {!!business.ownerRole && (
                        <Text style={styles.cardRole}>
                          {business.ownerRole}
                        </Text>
                      )}
                    </View>
                  </View>
                  <View style={styles.cardBottom}>
                    <View style={{ flex: 1 }}>
                      {!!business.tagline && (
                        <Text style={styles.cardTagline}>
                          {business.tagline}
                        </Text>
                      )}
                      {!!business.services?.length && (
                        <View style={styles.tagRow}>
                          {business.services.slice(0, 3).map((s) => (
                            <View key={s.id} style={styles.tag}>
                              <Text style={styles.tagText}>{s.name}</Text>
                            </View>
                          ))}
                        </View>
                      )}
                    </View>
                    {!!(business.city || business.country) && (
                      <Text style={styles.cardLocation}>
                        {[business.city, business.country]
                          .filter(Boolean)
                          .join(', ')}
                      </Text>
                    )}
                  </View>
                </View>
              ))}
            </ScrollView>

            <View style={styles.dots}>
              {active.map((b, i) => (
                <View
                  key={b.id}
                  style={[
                    styles.dot,
                    {
                      backgroundColor:
                        i === index ? theme.brandText : theme.border,
                    },
                  ]}
                />
              ))}
            </View>

            {contacts.length > 0 && (
              <>
                <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
                  REACH THEM
                </Text>
                {contacts.map((c) =>
                  c ? (
                    <Pressable
                      key={c.key}
                      style={[
                        styles.contactRow,
                        { backgroundColor: theme.surface },
                      ]}
                      onPress={() => void Linking.openURL(c.url)}
                      accessibilityRole="link"
                    >
                      <View
                        style={[
                          styles.contactIcon,
                          { backgroundColor: theme.bgAlt },
                        ]}
                      >
                        <Text>{c.emoji}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: theme.text, fontWeight: '600' }}>
                          {c.label}
                        </Text>
                        <Text style={{ color: theme.textMuted }}>
                          {c.value}
                        </Text>
                      </View>
                      <Icon
                        name="chevron.right"
                        size={14}
                        tintColor={theme.textSoft}
                      />
                    </Pressable>
                  ) : null,
                )}
              </>
            )}

            {archivedCount > 0 && (
              <Pressable
                style={[
                  styles.archiveRow,
                  {
                    borderColor: theme.brandText,
                    backgroundColor: theme.brandSoft,
                  },
                ]}
                onPress={() => router.push('/(account)/business/archives')}
                accessibilityRole="button"
              >
                <Text
                  style={{ color: theme.brandText, fontWeight: '600', flex: 1 }}
                >
                  Business Archives ({archivedCount})
                </Text>
                <Icon
                  name="chevron.right"
                  size={14}
                  tintColor={theme.brandText}
                />
              </Pressable>
            )}

            <Button
              title="Add another business"
              variant="outline"
              size="sm"
              onPress={() => router.push('/(account)/business/form')}
              style={styles.addButton}
            />
          </>
        )}
      </ScrollView>

      <Sheet
        visible={sheetOpen}
        onClose={closeSheet}
        title={current?.name ?? 'Business'}
      >
        {step === 'actions' && (
          <View style={styles.sheetBody}>
            <Pressable
              style={styles.sheetRow}
              onPress={() => {
                setSheetOpen(false)
                router.push({
                  pathname: '/(account)/business/form',
                  params: { id: current?.id },
                })
              }}
            >
              <Text style={styles.sheetRowTitle}>Edit business details</Text>
              <Text style={[styles.muted, { color: theme.textMuted }]}>
                Name, services, contacts
              </Text>
            </Pressable>
            <Pressable
              style={styles.sheetRow}
              onPress={() => setStep('archive')}
            >
              <Text style={styles.sheetRowTitle}>Archive business</Text>
              <Text style={[styles.muted, { color: theme.textMuted }]}>
                Hide it for now. Everything is kept and you can bring it back
                any time.
              </Text>
            </Pressable>
            <Pressable
              style={styles.sheetRow}
              onPress={() => setStep('delete')}
            >
              <Text style={[styles.sheetRowTitle, { color: theme.danger }]}>
                Delete business
              </Text>
              <Text style={[styles.muted, { color: theme.textMuted }]}>
                Removes the card and directory listing permanently.
              </Text>
            </Pressable>
          </View>
        )}

        {step === 'archive' && (
          <View style={styles.sheetBody}>
            <Text variant="h3">Archive {current?.name}?</Text>
            <Text style={[styles.muted, { color: theme.textMuted }]}>
              Archiving hides your business quietly, and nothing is lost.
            </Text>
            <View style={[styles.infoBox, { backgroundColor: theme.bgAlt }]}>
              <Text>• Your card and directory listing come down</Text>
              <Text>• All your details stay saved</Text>
              <Text>• Bring it back whenever you&apos;re ready</Text>
            </View>
            <Button
              title="Archive Business"
              onPress={confirmArchive}
              loading={archiveMutation.isPending}
            />
            <Pressable onPress={closeSheet} style={styles.keepButton}>
              <Text style={{ color: theme.brandText, fontWeight: '600' }}>
                Keep it live
              </Text>
            </Pressable>
          </View>
        )}

        {step === 'archived' && (
          <View style={[styles.sheetBody, styles.resultBody]}>
            <Text variant="h3">{current?.name} is archived</Text>
            <Text
              style={[
                styles.muted,
                { color: theme.textMuted, textAlign: 'center' },
              ]}
            >
              Your card and directory listing are hidden. Everything you added
              is saved and waiting whenever you want it back.
            </Text>
            <Button title="Done" onPress={afterResult} />
          </View>
        )}

        {step === 'delete' && (
          <View style={styles.sheetBody}>
            <Text variant="h3">Delete {current?.name}?</Text>
            <Text style={[styles.muted, { color: theme.textMuted }]}>
              This removes the card and directory listing permanently. It
              can&apos;t be undone.
            </Text>
            <Button
              title="Delete business"
              variant="danger"
              onPress={confirmDelete}
              loading={deleteMutation.isPending}
            />
            <Pressable onPress={closeSheet} style={styles.keepButton}>
              <Text style={{ color: theme.brandText, fontWeight: '600' }}>
                Keep it
              </Text>
            </Pressable>
          </View>
        )}

        {step === 'deleted' && (
          <View style={[styles.sheetBody, styles.resultBody]}>
            <Text variant="h3">{current?.name} has been deleted</Text>
            <Text
              style={[
                styles.muted,
                { color: theme.textMuted, textAlign: 'center' },
              ]}
            >
              Your business card and directory listing are gone.
            </Text>
            <Button title="Done" onPress={afterResult} />
          </View>
        )}
      </Sheet>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  roundButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundButtonSpacer: { width: 40, height: 40 },
  content: { paddingHorizontal: 20, paddingBottom: 40, gap: 12 },
  center: { alignItems: 'center', gap: 12, paddingTop: 60 },
  muted: { fontSize: 14, lineHeight: 20 },
  carousel: { gap: 12, paddingRight: 4 },
  card: {
    height: 210,
    borderRadius: 18,
    padding: 18,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  // Circles from the card design (350x220 artboard, scaled to the card).
  cardCircleTop: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    top: -157,
    left: 133,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  cardCircleBottom: {
    position: 'absolute',
    width: 379,
    height: 379,
    borderRadius: 190,
    top: 40,
    left: -19,
    overflow: 'hidden',
  },
  brand: { color: '#FFFFFF', fontSize: 22, fontWeight: '800' },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logo: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.7)',
  },
  logoText: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  cardNames: { flex: 1 },
  cardName: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  cardRole: { color: 'rgba(255,255,255,0.85)', fontSize: 14 },
  cardBottom: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  cardTagline: { color: '#FFFFFF', fontSize: 14, marginBottom: 6 },
  cardLocation: { color: '#FFFFFF', fontSize: 13 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.7)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  tagText: { color: '#FFFFFF', fontSize: 12 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  sectionLabel: { fontSize: 12, letterSpacing: 0.5, marginTop: 8 },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
  },
  contactIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  archiveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
  },
  addButton: { marginTop: 8 },
  sheetBody: { gap: 14, paddingBottom: 12 },
  sheetRow: { gap: 4, paddingVertical: 10 },
  sheetRowTitle: { fontSize: 17, fontWeight: '600' },
  infoBox: { borderRadius: 14, padding: 14, gap: 8 },
  keepButton: { alignItems: 'center', paddingVertical: 8 },
  resultBody: { alignItems: 'center' },
})
