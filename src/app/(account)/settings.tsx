import { useAppearanceStore } from '@/store/useAppearanceStore'
import { useTheme } from '@/hooks/use-theme'
import type { AppearancePreference } from '@/theme/themes'
import { BackButton } from '@/components/ui/BackButton'
import { ReactNode, useEffect, useState } from 'react'
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  TextInput,
  View,
} from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { router } from 'expo-router'
import { Icon } from '@/components/ui/Icon'
import type { SymbolViewProps } from 'expo-symbols'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Avatar } from '@/components/ui/Avatar'
import { Text } from '@/components/ui/Text'
import { Button } from '@/components/ui/Button'
import { Sheet } from '@/components/ui/Sheet'
import { OtpInput } from '@/components/flow/OtpInput'
import { NO_PROFILE } from '@/components/account/profile.data'
import { ApiError } from '@/api/client'
import {
  useConfirmPhoneChangeMutation,
  useLogoutMutation,
  useRequestEmailChangeMutation,
  useRequestPhoneChangeMutation,
  useRevokeOtherSessionsMutation,
  useRevokeSessionMutation,
  useSessions,
} from '@/api/hooks/auth.hooks'
import { useBlockedAccounts } from '@/api/hooks/users.hooks'
import { currentAppVersion } from '@/services/appUpdate'
import { useAuthStore } from '@/store/useAuthStore'
import { useUIStore } from '@/store/useUIStore'
import { colors } from '@/theme/colors'
import type { AuthSessionInfo } from '@/types/auth'
import { initialsOf } from '@/lib/initials'
import { EmptyState } from '@/components/ui/EmptyState'

type RowTone = 'default' | 'warning' | 'danger'

const TONE_COLORS: Record<
  RowTone,
  { bg: string; icon: string; title: string }
> = {
  default: {
    bg: colors.light.primary[50],
    icon: colors.light.primary[600],
    title: colors.light.text,
  },
  warning: {
    bg: colors.light.semantic.warningBg,
    icon: colors.light.semantic.warning,
    title: colors.light.semantic.warning,
  },
  danger: {
    bg: colors.light.semantic.errorBg,
    icon: colors.light.semantic.error,
    title: colors.light.semantic.error,
  },
}

function formatJoined(date: Date | undefined) {
  if (!date || Number.isNaN(date.getTime())) return 'recently'
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
  }).format(date)
}

function sessionIcon(session: AuthSessionInfo): SymbolViewProps['name'] {
  const text =
    `${session.deviceName ?? ''} ${session.userAgent ?? ''}`.toLowerCase()
  if (text.includes('ipad') || text.includes('tablet')) return 'ipad'
  if (text.includes('iphone') || text.includes('android')) return 'iphone'
  if (
    text.includes('mac') ||
    text.includes('windows') ||
    text.includes('linux')
  )
    return 'laptopcomputer'
  return 'display'
}

function sessionSubtitle(session: AuthSessionInfo) {
  const parts = [session.location]
  if (session.isCurrent) {
    parts.push('This device')
  } else if (session.lastActiveAt) {
    parts.push(`Last active ${new Date(session.lastActiveAt).toLocaleString()}`)
  }
  return parts.filter(Boolean).join(' · ')
}

function SettingsSection({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  const theme = useTheme()
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionLabel, { color: theme.textSoft }]}>
        {label}
      </Text>
      <View
        style={[
          styles.sectionCard,
          { backgroundColor: theme.bg },
          { backgroundColor: theme.bg },
        ]}
      >
        {children}
      </View>
    </View>
  )
}

const APPEARANCE_LABELS: Record<AppearancePreference, string> = {
  system: 'Match device',
  light: 'Light',
  dark: 'Dark',
}
const APPEARANCE_ORDER: AppearancePreference[] = ['system', 'light', 'dark']

function SettingsRow({
  icon,
  title,
  subtitle,
  onPress,
  right,
  tone = 'default',
  isFirst,
}: {
  icon: SymbolViewProps['name']
  title: string
  subtitle?: string
  onPress?: () => void
  right?: ReactNode
  tone?: RowTone
  isFirst?: boolean
}) {
  const theme = useTheme()
  const toneColors = TONE_COLORS[tone]
  return (
    <Pressable
      style={[
        styles.row,
        !isFirst && [styles.rowDivider, { borderTopColor: theme.border }],
      ]}
      onPress={onPress}
      disabled={!onPress}
    >
      <View style={[styles.rowIcon, { backgroundColor: toneColors.bg }]}>
        <Icon name={icon} size={17} tintColor={toneColors.icon} />
      </View>
      <View style={styles.rowText}>
        <Text style={[styles.rowTitle, { color: toneColors.title }]}>
          {title}
        </Text>
        {!!subtitle && (
          <Text
            style={[styles.rowSubtitle, { color: theme.textMuted }]}
            numberOfLines={1}
          >
            {subtitle}
          </Text>
        )}
      </View>
      {right ??
        (onPress && (
          <Icon name="chevron.right" size={14} tintColor={theme.textSoft} />
        ))}
    </Pressable>
  )
}

export default function SettingsScreen() {
  const theme = useTheme()
  const appearance = useAppearanceStore((s) => s.preference)
  const setAppearance = useAppearanceStore((s) => s.setPreference)
  const cycleAppearance = () =>
    setAppearance(
      APPEARANCE_ORDER[
        (APPEARANCE_ORDER.indexOf(appearance) + 1) % APPEARANCE_ORDER.length
      ],
    )
  const authUser = useAuthStore((s) => s.user)
  const { mutate: logout } = useLogoutMutation()
  const { mutateAsync: requestEmailChange, isPending: isEmailChangePending } =
    useRequestEmailChangeMutation()
  const { mutateAsync: requestPhoneChange, isPending: isSendPhoneOtpPending } =
    useRequestPhoneChangeMutation()
  const {
    mutateAsync: confirmPhoneChange,
    isPending: isConfirmPhoneChangePending,
  } = useConfirmPhoneChangeMutation()
  const { mutateAsync: revokeSession } = useRevokeSessionMutation()
  const { mutateAsync: revokeOtherSessions } = useRevokeOtherSessionsMutation()
  const showToast = useUIStore((s) => s.showToast)
  const openDrawer = useUIStore((s) => s.openDrawer)
  const profile = authUser ?? NO_PROFILE

  const [pushEnabled, setPushEnabled] = useState(true)
  const [twoFAEnabled, setTwoFAEnabled] = useState(profile.has2FA)

  const [emailSheetVisible, setEmailSheetVisible] = useState(false)
  const [phoneSheetVisible, setPhoneSheetVisible] = useState(false)
  const [sessionsSheetVisible, setSessionsSheetVisible] = useState(false)
  const [blockedSheetVisible, setBlockedSheetVisible] = useState(false)
  const [logoutSheetVisible, setLogoutSheetVisible] = useState(false)

  const { data: blockedAccounts = [] } = useBlockedAccounts(blockedSheetVisible)

  const [newEmail, setNewEmail] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [phoneStep, setPhoneStep] = useState<'enter' | 'code'>('enter')
  const [phoneCode, setPhoneCode] = useState('')

  const closeEmailSheet = () => {
    setEmailSheetVisible(false)
    setNewEmail('')
  }

  const closePhoneSheet = () => {
    setPhoneSheetVisible(false)
    setPhoneStep('enter')
    setNewPhone('')
    setPhoneCode('')
  }

  const handleSendEmailVerification = async () => {
    try {
      await requestEmailChange(newEmail.trim())
      showToast('Verification link sent to your new email address.', 'success')
      closeEmailSheet()
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Could not send verification email.'
      showToast(message, 'error')
    }
  }

  const handleSendPhoneOtp = async () => {
    try {
      await requestPhoneChange(`+234${newPhone.trim()}`)
      setPhoneStep('code')
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Could not send verification code.'
      showToast(message, 'error')
    }
  }

  const handleConfirmPhoneChange = async () => {
    try {
      await confirmPhoneChange({
        newPhone: `+234${newPhone.trim()}`,
        code: phoneCode,
      })
      showToast('Phone number updated.', 'success')
      closePhoneSheet()
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'That code didn’t work. Please try again.'
      showToast(message, 'error')
    }
  }

  const handleLogout = () => {
    setLogoutSheetVisible(false)
    logout(undefined)
    router.replace('/(auth)')
  }

  const {
    data: sessions = [],
    isLoading: isSessionsLoading,
    error: sessionsError,
  } = useSessions(sessionsSheetVisible)

  useEffect(() => {
    if (!sessionsError) return
    const message =
      sessionsError instanceof ApiError
        ? sessionsError.message
        : 'Could not load your active sessions.'
    showToast(message, 'error')
  }, [sessionsError, showToast])

  const handleRevokeSession = async (id: string) => {
    try {
      await revokeSession(id)
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Could not sign out that device.'
      showToast(message, 'error')
    }
  }

  const handleRevokeOtherSessions = async () => {
    try {
      await revokeOtherSessions()
      showToast('Signed out on all other devices.', 'success')
      setSessionsSheetVisible(false)
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Could not sign out other devices.'
      showToast(message, 'error')
    }
  }

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: theme.bgAlt },
        { backgroundColor: theme.bgAlt },
      ]}
      edges={['top']}
    >
      <View style={styles.headerRow}>
        <BackButton />
        <Text variant="h3" style={styles.headerTitle}>
          Settings
        </Text>
        <Pressable
          style={styles.headerSpacer}
          onPress={openDrawer}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Open menu"
        >
          <Icon name="list.bullet" size={18} tintColor={theme.text} />
        </Pressable>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={[colors.light.primary[500], colors.light.primary[700]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.profileBanner}
        >
          <Avatar
            uri={profile.avatarUrl}
            initials={initialsOf(profile.displayName)}
            size="md"
          />
          <View style={styles.profileBannerText}>
            <Text style={styles.profileBannerName}>{profile.displayName}</Text>
            <Text style={styles.profileBannerHandle}>{profile.handle}</Text>
            <View style={styles.tierBadge}>
              <Icon
                name="drop.fill"
                size={10}
                tintColor={colors.light.tertiary[600]}
              />
              <Text style={styles.tierBadgeText}>Growth Member</Text>
            </View>
          </View>
          <Pressable
            style={styles.editPill}
            onPress={() => router.push('/(account)/profile/edit')}
          >
            <Text style={styles.editPillText}>Edit</Text>
            <Icon
              name="chevron.right"
              size={11}
              tintColor={colors.light.neutral.white}
            />
          </Pressable>
        </LinearGradient>

        <SettingsSection label="Appearance">
          <SettingsRow
            icon="circle.lefthalf.filled"
            title="Theme"
            subtitle={APPEARANCE_LABELS[appearance]}
            onPress={cycleAppearance}
            isFirst
          />
        </SettingsSection>

        <SettingsSection label="Account">
          <SettingsRow
            icon="lock.fill"
            title="Change Password"
            subtitle="Update your login password"
            onPress={() => router.push('/(account)/security')}
            isFirst
          />
          <SettingsRow
            icon="phone"
            title="Phone Number"
            subtitle="+234 000-0000"
            onPress={() => setPhoneSheetVisible(true)}
          />
          <SettingsRow
            icon="envelope"
            title="Email Address"
            subtitle={profile.email}
            onPress={() => setEmailSheetVisible(true)}
          />
          <SettingsRow
            icon="globe"
            title="Language"
            subtitle="English"
            onPress={() => router.push('/(account)/language')}
          />
          <SettingsRow
            icon="shield.fill"
            title="Two-Factor Auth"
            subtitle="Add extra login security"
            right={
              <Switch
                value={twoFAEnabled}
                onValueChange={setTwoFAEnabled}
                trackColor={{
                  false: theme.border,
                  true: colors.light.primary[500],
                }}
                thumbColor={colors.light.neutral.white}
              />
            }
          />
          <SettingsRow
            icon="checkmark.shield.fill"
            title="Active Sessions"
            subtitle="Manage signed-in devices"
            onPress={() => setSessionsSheetVisible(true)}
          />
        </SettingsSection>

        <SettingsSection label="Billing & Subscription">
          <SettingsRow
            icon="creditcard.fill"
            title="Subscription"
            subtitle="Growth · ₦10,000/mo · Renews Aug 1, 2026"
            onPress={() => router.push('/(account)/subscription')}
            isFirst
          />
          <SettingsRow
            icon="receipt"
            title="Payment History"
            subtitle="Receipts & invoices"
            onPress={() => router.push('/(account)/billing')}
          />
        </SettingsSection>

        <SettingsSection label="Notifications">
          <SettingsRow
            icon="bell.fill"
            title="Push Notifications"
            subtitle="Events, replies, mentions"
            isFirst
            right={
              <Switch
                value={pushEnabled}
                onValueChange={setPushEnabled}
                trackColor={{
                  false: theme.border,
                  true: colors.light.primary[500],
                }}
                thumbColor={colors.light.neutral.white}
              />
            }
          />
        </SettingsSection>

        <SettingsSection label="Data & Privacy">
          <SettingsRow
            icon="arrow.down.circle"
            title="Export My Data"
            subtitle="Download all data · GDPR / NDPR"
            onPress={() => router.push('/(account)/data')}
            isFirst
          />
          <SettingsRow
            icon="person.2.slash.fill"
            title="Blocked Accounts"
            subtitle={`${blockedAccounts.length} account${blockedAccounts.length === 1 ? '' : 's'} blocked`}
            onPress={() => setBlockedSheetVisible(true)}
          />
          <SettingsRow
            icon="flag.fill"
            title="Report a Problem"
            subtitle="Let us know what's wrong"
            onPress={() => router.push('/(account)/report-problem')}
          />
          <SettingsRow
            icon="doc.text"
            title="Privacy Policy"
            subtitle="GDPR (UK) & NDPR (Nigeria)"
            onPress={() => router.push('/(account)/privacy-policy')}
          />
          <SettingsRow
            icon="doc.plaintext"
            title="Terms of Service"
            subtitle="Community guidelines & terms"
            onPress={() => router.push('/(account)/terms')}
          />
          <SettingsRow
            icon="arrow.clockwise"
            title="Check for Updates"
            subtitle={`Version ${currentAppVersion()}`}
            onPress={() => router.push('/(account)/updates')}
          />
          <SettingsRow
            icon="questionmark.circle.fill"
            title="Help Centre"
            subtitle="FAQs, guides & support"
            onPress={() => {}}
          />
        </SettingsSection>

        <SettingsSection label="Account Actions">
          <SettingsRow
            icon="rectangle.portrait.and.arrow.right"
            title="Log Out"
            subtitle="Sign out of your account"
            onPress={() => setLogoutSheetVisible(true)}
            tone="warning"
            isFirst
          />
          <SettingsRow
            icon="trash.fill"
            title="Delete Account"
            subtitle="Permanently erase all your data (GDPR)"
            onPress={() => router.push('/(account)/delete-account')}
            tone="danger"
          />
        </SettingsSection>

        <Text style={[styles.footer, { color: theme.textSoft }]}>
          Member since {formatJoined(profile.createdAt)} · Dang v1.0
        </Text>
      </ScrollView>

      <Sheet
        visible={emailSheetVisible}
        onClose={closeEmailSheet}
        title="Update Email Address"
      >
        <Text style={[styles.sheetLabel, { color: theme.textAlt }]}>
          Email Address
        </Text>
        <TextInput
          value={newEmail}
          onChangeText={setNewEmail}
          placeholder="Email address"
          placeholderTextColor={theme.textSoft}
          keyboardType="email-address"
          autoCapitalize="none"
          style={[
            [
              styles.sheetInput,
              { borderColor: theme.border, color: theme.text },
            ],
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
        />
        <Text style={[styles.sheetHelper, { color: theme.textMuted }]}>
          A verification link will be sent to your new email address.
        </Text>
        <Button
          title="Send Verification"
          disabled={!newEmail.trim()}
          loading={isEmailChangePending}
          style={styles.sheetButton}
          onPress={handleSendEmailVerification}
        />
        <Pressable style={styles.sheetCancel} onPress={closeEmailSheet}>
          <Text style={[styles.sheetCancelText, { color: theme.textMuted }]}>
            Cancel
          </Text>
        </Pressable>
      </Sheet>

      <Sheet
        visible={phoneSheetVisible}
        onClose={closePhoneSheet}
        title="Update Phone Number"
      >
        {phoneStep === 'enter' ? (
          <>
            <Text style={[styles.sheetLabel, { color: theme.textAlt }]}>
              Phone Number
            </Text>
            <View style={styles.phoneRow}>
              <View
                style={[
                  [styles.phoneCode, { borderColor: theme.border }],
                  { backgroundColor: theme.surface },
                  { backgroundColor: theme.surface },
                ]}
              >
                <Text style={[styles.phoneCodeText, { color: theme.text }]}>
                  +234
                </Text>
                <Icon
                  name="chevron.down"
                  size={11}
                  tintColor={theme.textSoft}
                />
              </View>
              <TextInput
                value={newPhone}
                onChangeText={setNewPhone}
                placeholder="8219876123"
                placeholderTextColor={theme.textSoft}
                keyboardType="phone-pad"
                style={[
                  [
                    styles.sheetInput,
                    { borderColor: theme.border, color: theme.text },
                  ],
                  { backgroundColor: theme.surface },
                  styles.phoneInput,
                ]}
              />
            </View>
            <Text style={[styles.sheetHelper, { color: theme.textMuted }]}>
              A verification code will be sent to your new phone number.
            </Text>
            <Button
              title="Send Code"
              disabled={!newPhone.trim()}
              loading={isSendPhoneOtpPending}
              style={styles.sheetButton}
              onPress={handleSendPhoneOtp}
            />
            <Pressable style={styles.sheetCancel} onPress={closePhoneSheet}>
              <Text
                style={[styles.sheetCancelText, { color: theme.textMuted }]}
              >
                Cancel
              </Text>
            </Pressable>
          </>
        ) : (
          <>
            <Text style={[styles.sheetLabel, { color: theme.textAlt }]}>
              Enter the code sent to +234{newPhone}
            </Text>
            <View style={styles.otpWrap}>
              <OtpInput
                length={6}
                value={phoneCode}
                onChangeText={setPhoneCode}
                autoFocus
              />
            </View>
            <Button
              title="Verify & Save"
              disabled={phoneCode.length < 6}
              loading={isConfirmPhoneChangePending}
              style={styles.sheetButton}
              onPress={handleConfirmPhoneChange}
            />
            <Pressable
              style={styles.sheetCancel}
              onPress={() => setPhoneStep('enter')}
            >
              <Text
                style={[styles.sheetCancelText, { color: theme.textMuted }]}
              >
                Back
              </Text>
            </Pressable>
          </>
        )}
      </Sheet>

      <Sheet
        visible={sessionsSheetVisible}
        onClose={() => setSessionsSheetVisible(false)}
        title="Active Sessions"
      >
        {isSessionsLoading && sessions.length === 0 ? (
          <Text style={[styles.sheetHelper, { color: theme.textMuted }]}>
            Loading your active sessions…
          </Text>
        ) : (
          <View style={styles.sessionsList}>
            {sessions.map((session) => (
              <View key={session.id} style={styles.sessionRow}>
                <View
                  style={[
                    styles.sessionIcon,
                    { backgroundColor: theme.bg },
                    { backgroundColor: theme.bg },
                  ]}
                >
                  <Icon
                    name={sessionIcon(session)}
                    size={18}
                    tintColor={colors.light.primary[600]}
                  />
                </View>
                <View style={styles.rowText}>
                  <Text style={styles.rowTitle}>
                    {session.deviceName ?? 'Unknown device'}
                  </Text>
                  <Text
                    style={[styles.rowSubtitle, { color: theme.textMuted }]}
                  >
                    {sessionSubtitle(session)}
                  </Text>
                </View>
                {session.isCurrent ? (
                  <View
                    style={[
                      styles.currentBadge,
                      { backgroundColor: theme.successSoft },
                    ]}
                  >
                    <Text
                      style={[
                        styles.currentBadgeText,
                        { color: theme.success },
                      ]}
                    >
                      Current
                    </Text>
                  </View>
                ) : (
                  <Pressable onPress={() => handleRevokeSession(session.id)}>
                    <Text style={[styles.signOutText, { color: theme.danger }]}>
                      Sign out
                    </Text>
                  </Pressable>
                )}
              </View>
            ))}
            {sessions.length === 0 && (
              <EmptyState compact title="No active sessions found" />
            )}
          </View>
        )}
        <Button
          title="Sign out on all other devices"
          variant="outline"
          disabled={sessions.filter((s) => !s.isCurrent).length === 0}
          style={styles.signOutAllButton}
          onPress={handleRevokeOtherSessions}
        />
      </Sheet>

      <Sheet
        visible={blockedSheetVisible}
        onClose={() => setBlockedSheetVisible(false)}
        title="Blocked Accounts"
      >
        {blockedAccounts.length === 0 ? (
          <View style={styles.blockedEmpty}>
            <View style={styles.blockedIconWrap}>
              <Icon
                name="person.crop.square"
                size={40}
                tintColor={colors.light.primary[400]}
              />
            </View>
            <EmptyState compact title="No blocked accounts" />
            <Text
              style={[styles.blockedDescription, { color: theme.textMuted }]}
            >
              Block someone from their profile to prevent them from seeing your
              posts or messaging you.
            </Text>
          </View>
        ) : (
          <View style={styles.sessionsList}>
            {blockedAccounts.map((account) => (
              <View key={account.id} style={styles.sessionRow}>
                <Avatar
                  uri={account.avatarUrl}
                  initials={initialsOf(account.displayName)}
                  size="sm"
                />
                <View style={styles.rowText}>
                  <Text style={styles.rowTitle}>{account.displayName}</Text>
                  <Text
                    style={[styles.rowSubtitle, { color: theme.textMuted }]}
                  >
                    @{account.handle}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
        <Pressable
          style={styles.softButton}
          onPress={() => setBlockedSheetVisible(false)}
        >
          <Text style={styles.softButtonText}>Close</Text>
        </Pressable>
      </Sheet>

      <Sheet
        visible={logoutSheetVisible}
        onClose={() => setLogoutSheetVisible(false)}
        title="Logout of Dang?"
      >
        <Text style={[styles.sheetHelper, { color: theme.textMuted }]}>
          You&rsquo;ll need to sign back in to access your account.
        </Text>
        <Pressable
          style={[
            styles.dangerSoftButton,
            { backgroundColor: theme.dangerSoft },
          ]}
          onPress={handleLogout}
        >
          <Text style={[styles.dangerSoftButtonText, { color: theme.danger }]}>
            Logout
          </Text>
        </Pressable>
        <Pressable
          style={styles.sheetCancel}
          onPress={() => setLogoutSheetVisible(false)}
        >
          <Text style={[styles.sheetCancelText, { color: theme.textMuted }]}>
            Cancel
          </Text>
        </Pressable>
      </Sheet>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  headerTitle: {
    fontSize: 20,
  },
  headerSpacer: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
    gap: 4,
  },
  profileBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 20,
    padding: 16,
    marginBottom: 20,
  },
  profileBannerText: {
    flex: 1,
    gap: 6,
  },
  profileBannerName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.light.neutral.white,
  },
  profileBannerHandle: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.75)',
  },
  tierBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginTop: 2,
  },
  tierBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.light.neutral.white,
  },
  editPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.25)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  editPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.light.neutral.white,
  },
  section: {
    marginBottom: 20,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: 8,
    marginLeft: 4,
  },
  sectionCard: {
    borderRadius: 18,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  rowDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  rowSubtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  footer: {
    textAlign: 'center',
    fontSize: 12,
    marginTop: 8,
  },
  sheetLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  sheetInput: {
    borderWidth: 1.5,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
  },
  sheetHelper: {
    fontSize: 13,
    marginTop: 10,
    lineHeight: 18,
  },
  otpWrap: {
    marginTop: 12,
    alignItems: 'center',
  },
  sheetButton: {
    borderRadius: 999,
    backgroundColor: colors.light.primary[500],
    marginTop: 18,
  },
  sheetCancel: {
    alignItems: 'center',
    paddingVertical: 14,
  },
  sheetCancelText: {
    fontSize: 14,
    fontWeight: '600',
  },
  phoneRow: {
    flexDirection: 'row',
    gap: 10,
  },
  phoneCode: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1.5,
    borderRadius: 16,
    paddingHorizontal: 14,
  },
  phoneCodeText: {
    fontSize: 15,
    fontWeight: '600',
  },
  phoneInput: {
    flex: 1,
  },
  sessionsList: {
    gap: 10,
    marginBottom: 16,
  },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.light.primary[50],
    borderRadius: 16,
    padding: 12,
  },
  sessionIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  currentBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  currentBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  signOutText: {
    fontSize: 13,
    fontWeight: '700',
  },
  signOutAllButton: {
    borderRadius: 999,
    borderColor: colors.light.semantic.error,
  },
  blockedEmpty: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  blockedIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: colors.light.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  blockedTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 6,
  },
  blockedDescription: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  softButton: {
    backgroundColor: colors.light.primary[50],
    borderRadius: 999,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 20,
  },
  softButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.light.primary[600],
  },
  dangerSoftButton: {
    borderRadius: 999,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 16,
  },
  dangerSoftButtonText: {
    fontSize: 15,
    fontWeight: '700',
  },
})
