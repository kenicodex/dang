import { useTheme } from '@/hooks/use-theme'
import {
  PageError,
  PageLoading,
  PageNotFound,
} from '@/components/ui/PageStates'
import { useState } from 'react'
import { Image } from 'expo-image'
import { router, useLocalSearchParams } from 'expo-router'
import { Icon } from '@/components/ui/Icon'
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'

import { Text } from '@/components/ui/Text'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { ActionSheet } from '@/components/ui/ActionSheet'
import { usePaystack } from 'react-native-paystack-webview'
import {
  useDownloadCalendarFile,
  useEvent,
  useEventPrice,
  useRsvp,
} from '@/api/hooks'
import { eventsApi, type EventPrice } from '@/api/services/events.service'
import { ApiError } from '@/api/client'
import { seatsUrgent, formatNaira } from '@/components/events'
import { useEventsStore, useUIStore } from '@/store'
import { useAuthStore } from '@/store/useAuthStore'
import { addIcsEventToCalendar } from '@/lib/calendarSync'
import { colors } from '@/theme/colors'
import { shadows } from '@/theme/shadows'
import {
  eventStartDate,
  eventStartTime,
  eventIsVirtual,
  eventPriceLabel,
  eventImageUrl,
} from '@/lib/events/eventView'

type RSVPStep = 'details' | 'payment' | 'confirmation' | 'success'

const DISABILITY_OPTIONS = [
  'None',
  'Mobility access needed',
  'Visual or hearing support needed',
  'Dietary restriction',
  'Prefer not to say',
]

export default function EventRSVPScreen() {
  const theme = useTheme()
  const { id } = useLocalSearchParams<{ id: string }>()
  const eventsQuery = useEvent(id)
  const event = eventsQuery.data
  const rsvp = useEventsStore((s) => s.rsvp)
  const setTicket = useEventsStore((s) => s.setTicket)
  const rsvpMutation = useRsvp()
  const showToast = useUIStore((s) => s.showToast)

  const [step, setStep] = useState<RSVPStep>('details')
  // Paystack checkout for a paid event, shown in-app. Set until the page closes.
  const { popup } = usePaystack()
  // Prefill attendee details from the signed-in member's profile.
  const profile = useAuthStore((s) => s.user)
  const profileName = profile
    ? [profile.firstName, profile.lastName].filter(Boolean).join(' ') ||
      profile.displayName ||
      ''
    : ''
  const [fullName, setFullName] = useState(profileName)
  const [email, setEmail] = useState(profile?.email ?? '')
  const [disability, setDisability] = useState('')
  const [optionsVisible, setOptionsVisible] = useState(false)
  const [couponCode, setCouponCode] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState('')
  const [couponPrice, setCouponPrice] = useState<EventPrice | null>(null)
  const couponApplied = appliedCoupon.length > 0
  const baseQuery = useEventPrice(id)
  const calendarMutation = useDownloadCalendarFile()
  const ticketId = useEventsStore((s) => s.ticketIds[id])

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

  const eventPriceMajor = (event.priceMinorUnits ?? 0) / 100
  const isPaid = eventPriceMajor > 0
  const steps: { key: RSVPStep; label: string }[] = isPaid
    ? [
        { key: 'details', label: 'Details' },
        { key: 'payment', label: 'Payment' },
        { key: 'confirmation', label: 'Confirmation' },
      ]
    : [
        { key: 'details', label: 'Details' },
        { key: 'confirmation', label: 'Confirmation' },
      ]
  const stepIndex = steps.findIndex((s) => s.key === step)
  const urgent = seatsUrgent(event)

  // Prices come from GET /events/{id}/price; the coupon quote replaces the base quote once applied.
  const quote = couponPrice ?? baseQuery.data
  const ticketPrice = quote?.price ?? eventPriceMajor
  const processingFee =
    quote?.processingFee ?? (event.processingFeeMinorUnits ?? 0) / 100
  const discount = quote?.discount ?? 0
  const total = quote?.total ?? ticketPrice + processingFee - discount

  const capacity = event.capacity ?? 0
  // null means unlimited seats: no sold-out state and no progress bar.
  const unlimited = event.seatsRemaining === null
  const remaining = event.seatsRemaining ?? 0
  const progress = capacity > 0 ? Math.min(1, remaining / capacity) : 0
  const canConfirm = fullName.trim().length > 0 && email.trim().length > 0

  // Adds the event's date, time and location to the device calendar
  // straight after RSVP, using the server's .ics file as the source.
  const addToCalendarAutomatically = (eventId: string, title: string) => {
    calendarMutation.mutate(eventId, {
      onSuccess: async (ics) => {
        const outcome = await addIcsEventToCalendar(ics, title)
        if (outcome === 'added') {
          showToast('Added to your calendar.', 'success')
        } else if (outcome === 'denied') {
          showToast(
            'Allow calendar access in Settings to add events automatically.',
            'info',
          )
        }
      },
      onError: () => undefined,
    })
  }

  const goBack = () => {
    if (step === 'payment') setStep('details')
    else if (step === 'confirmation') setStep(isPaid ? 'payment' : 'details')
    else router.back()
  }

  if (step === 'success') {
    return (
      <SafeAreaView
        style={[
          styles.safeArea,
          { backgroundColor: theme.bgAlt },
          { backgroundColor: theme.bgAlt },
        ]}
        edges={['top', 'bottom']}
      >
        <View style={styles.topBar}>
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
          <View
            style={[
              styles.circleButton,
              { backgroundColor: theme.surface },
              { backgroundColor: theme.surface },
            ]}
          >
            <Icon name="ellipsis" size={16} tintColor={theme.text} />
          </View>
        </View>

        <View style={styles.successBody}>
          <View
            style={[styles.successIcon, { backgroundColor: theme.successSoft }]}
          >
            <Icon
              name="checkmark"
              size={30}
              tintColor={theme.success}
              weight="bold"
            />
          </View>
          <Text variant="h2" style={styles.successTitle}>
            You&rsquo;re Registered!
          </Text>
          <Text style={[styles.successSubtitle, { color: theme.textMuted }]}>
            {event.title}
            {'\n'}
            {eventStartDate(event)} · {eventStartTime(event)}
          </Text>
        </View>

        <View style={styles.successFooter}>
          <LinearGradient
            colors={[colors.light.primary[500], colors.light.primary[700]]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.calendarGradient}
          >
            <Button
              title="Add to Calendar"
              onPress={() =>
                calendarMutation.mutate(event.id, {
                  onSuccess: (ics) =>
                    Share.share({
                      title: `${event.title}.ics`,
                      message: ics,
                    }).catch(() =>
                      showToast("Couldn't open the calendar file.", 'error'),
                    ),
                  onError: () =>
                    showToast("Couldn't get the calendar file.", 'error'),
                })
              }
              style={styles.calendarButton}
            />
          </LinearGradient>

          <View style={styles.successActionsRow}>
            <Pressable
              style={[
                styles.successActionButton,
                { backgroundColor: theme.surface },
                { backgroundColor: theme.surface },
              ]}
              onPress={() =>
                Share.share({
                  message: `I'm going to ${event.title}. Join me!`,
                }).catch(() => undefined)
              }
            >
              <Icon name="person.badge.plus" size={15} tintColor={theme.text} />
              <Text style={[styles.successActionText, { color: theme.text }]}>
                Invite Friends
              </Text>
            </Pressable>
            <Pressable
              style={[
                styles.successActionButton,
                { backgroundColor: theme.surface },
                { backgroundColor: theme.surface },
              ]}
              onPress={() =>
                ticketId
                  ? router.push(`/(events)/ticket/${ticketId}`)
                  : Share.share({ message: event.title }).catch(() => undefined)
              }
            >
              <Icon
                name="square.and.arrow.up"
                size={15}
                tintColor={theme.text}
              />
              <Text style={[styles.successActionText, { color: theme.text }]}>
                Share Invite
              </Text>
            </Pressable>
          </View>

          <Pressable
            style={styles.returnLink}
            onPress={() => router.push('/(events)')}
          >
            <Text style={[styles.returnLinkText, { color: theme.textMuted }]}>
              Return Home
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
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
      <View style={styles.topBar}>
        <Pressable
          style={[
            styles.circleButton,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
          onPress={goBack}
        >
          <Icon name="chevron.left" size={18} tintColor={theme.text} />
        </Pressable>
        <View
          style={[
            styles.circleButton,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
        >
          <Icon name="ellipsis" size={16} tintColor={theme.text} />
        </View>
      </View>

      <View style={styles.stepperRow}>
        {steps.map((s, i) => {
          const done = i < stepIndex
          const current = i === stepIndex
          return (
            <View key={s.key} style={styles.stepGroup}>
              <View style={styles.stepNode}>
                <View
                  style={[
                    styles.stepCircle,
                    (done || current) && styles.stepCircleDone,
                  ]}
                >
                  {done || current ? (
                    <Icon
                      name="checkmark"
                      size={12}
                      tintColor={colors.light.neutral.white}
                      weight="bold"
                    />
                  ) : (
                    <Text
                      style={[
                        styles.stepPendingText,
                        { color: theme.textSoft },
                      ]}
                    >
                      {String(i + 1).padStart(2, '0')}
                    </Text>
                  )}
                </View>
                <Text
                  style={
                    done || current
                      ? styles.stepLabelActive
                      : [styles.stepLabelPending, { color: theme.textSoft }]
                  }
                >
                  {s.label}
                </Text>
              </View>
              {i < steps.length - 1 && <View style={styles.stepLine} />}
            </View>
          )
        })}
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.summaryCard,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
        >
          <Image
            source={{ uri: eventImageUrl(event) }}
            style={styles.summaryImage}
            contentFit="cover"
          />
          <View style={styles.summaryInfo}>
            <Text
              style={[styles.summaryTitle, { color: theme.text }]}
              numberOfLines={2}
            >
              {event.title}
            </Text>
            <View style={styles.summaryDateRow}>
              <Icon
                name="calendar"
                size={12}
                tintColor={colors.light.primary[500]}
              />
              <Text style={[styles.summaryDate, { color: theme.textMuted }]}>
                {eventStartDate(event)} · {eventStartTime(event)}
              </Text>
            </View>
            <Text
              style={[
                [styles.summaryPrice, { color: theme.text }],
                eventPriceLabel(event) === 'Free' && [
                  styles.summaryPriceFree,
                  { color: theme.success },
                ],
              ]}
            >
              {eventPriceLabel(event) ?? 'Free'}
            </Text>
          </View>
        </View>

        {(unlimited || capacity > 0) && (
          <View
            style={[
              [styles.seatsCard, { backgroundColor: theme.successSoft }],
              urgent && [
                styles.seatsCardUrgent,
                { backgroundColor: theme.dangerSoft },
              ],
            ]}
          >
            <View style={styles.seatsRow}>
              <Icon
                name="person.2.fill"
                size={14}
                tintColor={urgent ? theme.danger : theme.success}
              />
              <Text
                style={[
                  [styles.seatsLabel, { color: theme.success }],
                  urgent && [styles.seatsLabelUrgent, { color: theme.danger }],
                ]}
              >
                {unlimited ? 'Unlimited seats' : `${remaining} seats remaining`}
              </Text>
            </View>
            {!unlimited && (
              <View style={styles.seatsBarRow}>
                <View
                  style={[
                    styles.seatsBarTrack,
                    urgent && styles.seatsBarTrackUrgent,
                  ]}
                >
                  <View
                    style={[
                      [styles.seatsBarFill, { backgroundColor: theme.success }],
                      urgent && [
                        styles.seatsBarFillUrgent,
                        { backgroundColor: theme.danger },
                      ],
                      { width: `${progress * 100}%` },
                    ]}
                  />
                </View>
                <Text style={[styles.seatsTotal, { color: theme.textMuted }]}>
                  {capacity}
                </Text>
              </View>
            )}
          </View>
        )}

        {step === 'details' ? (
          <>
            <Text variant="label" style={styles.sectionLabel}>
              Secure your attendance
            </Text>

            <Input
              label="Full Name"
              placeholder="e.g. Sarah Johnatan"
              value={fullName}
              onChangeText={setFullName}
              containerStyle={styles.field}
            />
            <Input
              label="Email Address"
              placeholder="e.g. sarah@techher.org"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
              containerStyle={styles.field}
            />

            <Text style={[styles.fieldLabel, { color: theme.textAlt }]}>
              Do you have any disabilities?
            </Text>
            <Pressable
              style={[
                [styles.selectField, { borderColor: theme.border }],
                { backgroundColor: theme.surface },
                { backgroundColor: theme.surface },
              ]}
              onPress={() => setOptionsVisible(true)}
            >
              <Text
                style={[
                  [styles.selectFieldText, { color: theme.text }],
                  !disability && [
                    styles.selectFieldPlaceholder,
                    { color: theme.textSoft },
                  ],
                ]}
              >
                {disability || 'Select an option'}
              </Text>
              <Icon name="chevron.down" size={14} tintColor={theme.textSoft} />
            </Pressable>
          </>
        ) : step === 'payment' ? (
          <>
            <Text variant="h3" style={styles.paymentSectionTitle}>
              Make Payment
            </Text>

            <View
              style={[
                styles.paymentCard,
                { backgroundColor: theme.surface },
                { backgroundColor: theme.surface },
              ]}
            >
              <View style={styles.paymentFieldLabelRow}>
                <Icon name="creditcard" size={14} tintColor={theme.textMuted} />
                <Text
                  style={[styles.paymentFieldLabel, { color: theme.textAlt }]}
                >
                  Payment method
                </Text>
              </View>
              {/* Card, bank and USSD details are entered on Paystack's secure page, not here. */}
              <View style={styles.paymentFieldLabelRow}>
                <Icon
                  name="checkmark.circle.fill"
                  size={16}
                  tintColor={colors.light.primary[500]}
                />
                <Text style={[styles.paymentFieldLabel, { color: theme.text }]}>
                  Paystack
                </Text>
              </View>
              <Text style={[styles.footerHint, { color: theme.textSoft }]}>
                Pay securely with your card, bank transfer or USSD on Paystack.
              </Text>
            </View>

            <View
              style={[
                styles.paymentCard,
                { backgroundColor: theme.surface },
                { backgroundColor: theme.surface },
              ]}
            >
              <View style={styles.paymentFieldLabelRow}>
                <Icon name="tag" size={14} tintColor={theme.textMuted} />
                <Text
                  style={[styles.paymentFieldLabel, { color: theme.textAlt }]}
                >
                  Coupon Code (Optional)
                </Text>
              </View>
              <View style={styles.couponRow}>
                <Input
                  placeholder="Enter code..."
                  autoCapitalize="characters"
                  value={couponCode}
                  onChangeText={setCouponCode}
                  containerStyle={styles.couponInput}
                />
                <Pressable
                  style={styles.applyButton}
                  onPress={() => {
                    const code = couponCode.trim().toUpperCase()
                    if (!code) return
                    eventsApi
                      .getPrice(event.id, code)
                      .then((price) => {
                        setCouponPrice(price)
                        setAppliedCoupon(code)
                        showToast('Coupon applied.', 'success')
                      })
                      .catch(() => showToast('Invalid coupon code.', 'error'))
                  }}
                >
                  <Text style={styles.applyButtonText}>Apply</Text>
                </Pressable>
              </View>
            </View>

            <View
              style={[
                styles.priceBreakdownCard,
                { backgroundColor: theme.surface },
                { backgroundColor: theme.surface },
              ]}
            >
              <View style={styles.priceRow}>
                <Text
                  style={[styles.priceRowLabel, { color: theme.textMuted }]}
                >
                  Event ticket
                </Text>
                <Text style={[styles.priceRowValue, { color: theme.textAlt }]}>
                  {formatNaira(ticketPrice)}
                </Text>
              </View>
              <View style={styles.priceRow}>
                <Text
                  style={[styles.priceRowLabel, { color: theme.textMuted }]}
                >
                  Processing fee
                </Text>
                <Text style={[styles.priceRowValue, { color: theme.textAlt }]}>
                  {formatNaira(processingFee)}
                </Text>
              </View>
              {couponApplied && (
                <View style={styles.priceRow}>
                  <Text
                    style={[styles.priceRowLabel, { color: theme.textMuted }]}
                  >
                    Coupon ({appliedCoupon})
                  </Text>
                  <Text
                    style={[styles.discountValue, { color: theme.success }]}
                  >
                    -{formatNaira(discount)}
                  </Text>
                </View>
              )}
              <View style={styles.priceDivider} />
              <View style={styles.priceRow}>
                <Text style={[styles.totalLabel, { color: theme.text }]}>
                  Total
                </Text>
                <Text style={[styles.totalValue, { color: theme.text }]}>
                  {formatNaira(total)}
                </Text>
              </View>
            </View>
          </>
        ) : (
          <View style={styles.confirmSection}>
            <View
              style={[
                styles.confirmIcon,
                { backgroundColor: theme.successSoft },
              ]}
            >
              <Icon
                name="checkmark"
                size={26}
                tintColor={theme.success}
                weight="bold"
              />
            </View>
            <Text variant="h3" style={styles.confirmTitle}>
              All set!
            </Text>
            <Text style={[styles.confirmSubtitle, { color: theme.textMuted }]}>
              Review your details and confirm your spot.
            </Text>

            <View style={styles.detailRowsCard}>
              <DetailRow label="Event" value={event.title} />
              <DetailRow
                label="Date"
                value={`${eventStartDate(event)} at ${eventStartTime(event)}`}
              />
              <DetailRow
                label="Location"
                value={
                  eventIsVirtual(event)
                    ? 'Virtual'
                    : `${event.address}, Nigeria`
                }
              />
              <DetailRow
                label="Type"
                value={eventIsVirtual(event) ? 'Virtual' : 'In Person'}
              />
              <DetailRow
                label="Price"
                value={
                  isPaid
                    ? formatNaira(total)
                    : (eventPriceLabel(event) ?? 'Free')
                }
              />
            </View>
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        {step === 'details' ? (
          <>
            <Button
              title="Confirm Attendance"
              disabled={!canConfirm}
              onPress={() => setStep(isPaid ? 'payment' : 'confirmation')}
              style={styles.footerButton}
            />
            <Text style={[styles.footerHint, { color: theme.textSoft }]}>
              A calendar invite &amp; entry QR code will be sent to your email.
            </Text>
          </>
        ) : step === 'payment' ? (
          <>
            <Button
              title="Continue with Paystack"
              onPress={() => setStep('confirmation')}
              style={styles.footerButton}
            />
            <Text style={[styles.footerHint, { color: theme.textSoft }]}>
              A calendar invite &amp; entry QR code will be sent to your email.
            </Text>
          </>
        ) : (
          <Button
            title={
              isPaid
                ? `Pay ${formatNaira(total)} with Paystack`
                : 'Confirm Registration'
            }
            disabled={rsvpMutation.isPending}
            loading={rsvpMutation.isPending}
            onPress={async () => {
              try {
                const result = await rsvpMutation.mutateAsync({
                  id: event.id,
                  input: {
                    fullName: fullName.trim(),
                    email: email.trim(),
                    // Paid events go through a hosted checkout; no card details are sent here.
                    ...(isPaid ? { provider: 'PAYSTACK', method: 'CARD' } : {}),
                    ...(couponApplied ? { couponCode: appliedCoupon } : {}),
                  },
                })
                if (isPaid) {
                  // Paid: the spot is confirmed only after the Paystack checkout completes.
                  const ticketId = result.ticketId ?? undefined
                  if (!result.reference) {
                    showToast(
                      'Could not start the payment. Please try again.',
                      'error',
                    )
                    return
                  }
                  popup.checkout({
                    email: email.trim(),
                    // Prices are in naira. The Paystack library converts to kobo itself.
                    amount: Math.round(total),
                    reference: result.reference,
                    onSuccess: () => {
                      // The server confirms the payment (webhook), so refetch the event too.
                      eventsQuery.refetch()
                      rsvp(event.id)
                      if (ticketId) setTicket(event.id, ticketId)
                      setStep('success')
                      addToCalendarAutomatically(event.id, event.title)
                    },
                    onCancel: () =>
                      showToast(
                        'Payment was not completed. Your spot is not confirmed yet.',
                        'info',
                      ),
                    onError: () =>
                      showToast(
                        'Payment could not be completed. Your spot is not confirmed yet.',
                        'error',
                      ),
                  })
                  return
                }
                rsvp(event.id)
                if (result.ticketId) setTicket(event.id, result.ticketId)
                setStep('success')
                addToCalendarAutomatically(event.id, event.title)
              } catch (err) {
                showToast(
                  err instanceof ApiError
                    ? err.message
                    : 'Could not complete your registration. Please try again.',
                  'error',
                )
              }
            }}
            style={styles.footerButton}
          />
        )}
      </View>

      <ActionSheet
        visible={optionsVisible}
        onClose={() => setOptionsVisible(false)}
        actions={DISABILITY_OPTIONS.map((option) => ({
          label: option,
          onPress: () => setDisability(option),
        }))}
      />
    </SafeAreaView>
  )
}

function DetailRow({ label, value }: { label: string; value: string }) {
  const theme = useTheme()
  return (
    <View
      style={[
        styles.detailRow,
        { backgroundColor: theme.surface },
        { backgroundColor: theme.surface },
      ]}
    >
      <Text style={[styles.detailRowLabel, { color: theme.textMuted }]}>
        {label}
      </Text>
      <Text
        style={[styles.detailRowValue, { color: theme.text }]}
        numberOfLines={1}
      >
        {value}
      </Text>
    </View>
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
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    paddingTop: 20,
    paddingBottom: 8,
  },
  stepGroup: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  stepNode: {
    alignItems: 'center',
    gap: 6,
    width: 78,
  },
  stepCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleDone: {
    backgroundColor: colors.light.primary[500],
  },
  stepCirclePending: {
    borderWidth: 1.5,
  },
  stepPendingText: {
    fontSize: 11,
    fontWeight: '700',
  },
  stepLabelActive: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.light.primary[600],
  },
  stepLabelPending: {
    fontSize: 12,
    fontWeight: '600',
  },
  stepLine: {
    width: 32,
    height: 1.5,
    backgroundColor: colors.light.border,
    marginTop: 13,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 40,
  },
  summaryCard: {
    flexDirection: 'row',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
    ...shadows.sm,
  },
  summaryImage: {
    width: 64,
    height: 64,
  },
  summaryInfo: {
    flex: 1,
    padding: 12,
    justifyContent: 'center',
    gap: 4,
  },
  summaryTitle: {
    fontSize: 14,
    fontWeight: '500',
  },
  summaryDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  summaryDate: {
    fontSize: 12,
  },
  summaryPrice: {
    fontSize: 13,
    fontWeight: '700',
  },
  summaryPriceFree: {},
  seatsCard: {
    borderRadius: 16,
    padding: 14,
    marginBottom: 20,
  },
  seatsCardUrgent: {},
  seatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  seatsLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
  seatsLabelUrgent: {},
  seatsBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  seatsBarTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(16,185,129,0.2)',
    overflow: 'hidden',
  },
  seatsBarTrackUrgent: {
    backgroundColor: 'rgba(239,68,68,0.15)',
  },
  seatsBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  seatsBarFillUrgent: {},
  seatsTotal: {
    fontSize: 12,
  },
  sectionLabel: {
    marginBottom: 12,
  },
  field: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  selectField: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  selectFieldText: {
    fontSize: 15,
  },
  selectFieldPlaceholder: {},
  paymentSectionTitle: {
    marginBottom: 14,
  },
  paymentCard: {
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
  },
  paymentFieldLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  paymentFieldLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  rowField: {
    flex: 1,
  },
  couponRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  couponInput: {
    flex: 1,
  },
  applyButton: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: colors.light.primary[100],
  },
  applyButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.light.primary[600],
  },
  priceBreakdownCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 8,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  priceRowLabel: {
    fontSize: 13,
  },
  priceRowValue: {
    fontSize: 13,
  },
  discountValue: {
    fontSize: 13,
    fontWeight: '600',
  },
  priceDivider: {
    height: 1,
    backgroundColor: colors.light.border,
    marginVertical: 6,
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: '700',
  },
  totalValue: {
    fontSize: 15,
    fontWeight: '800',
  },
  confirmSection: {
    alignItems: 'center',
    paddingTop: 8,
  },
  confirmIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  confirmTitle: {
    marginBottom: 4,
  },
  confirmSubtitle: {
    fontSize: 13,
    marginBottom: 24,
  },
  detailRowsCard: {
    width: '100%',
    gap: 10,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  detailRowLabel: {
    fontSize: 13,
  },
  detailRowValue: {
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
    marginLeft: 12,
    textAlign: 'right',
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
  },
  footerButton: {
    borderRadius: 999,
  },
  footerHint: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 10,
  },
  successBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  successIcon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  successTitle: {
    marginBottom: 8,
  },
  successSubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  successFooter: {
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  calendarGradient: {
    borderRadius: 999,
    marginBottom: 12,
  },
  calendarButton: {
    backgroundColor: 'transparent',
    borderRadius: 999,
  },
  successActionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  successActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 999,
    paddingVertical: 14,
  },
  successActionText: {
    fontSize: 14,
    fontWeight: '600',
  },
  returnLink: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  returnLinkText: {
    fontSize: 14,
  },
})
