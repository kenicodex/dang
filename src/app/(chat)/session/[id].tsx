import { comingSoon } from '@/components/ui/comingSoon'
import { useTheme } from '@/hooks/use-theme'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { router, useLocalSearchParams } from 'expo-router'
import { Icon } from '@/components/ui/Icon'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { GlassView } from '@/components/ui/GlassView'
import { Text } from '@/components/ui/Text'
import type { CircleSession } from '@/types/chat'
import { colors } from '@/theme/colors'
import { initialsOf } from '@/lib/initials'

export default function CircleSessionScreen() {
  const theme = useTheme()
  const { id } = useLocalSearchParams<{ id: string }>()
  // No API endpoint yet.
  const session = undefined as CircleSession | undefined

  if (!session) {
    return (
      <SafeAreaView
        style={[
          styles.safeArea,
          { backgroundColor: theme.bg },
          { backgroundColor: theme.bg },
        ]}
        edges={['top']}
      >
        <Text style={[styles.emptyRoute, { color: theme.textMuted }]}>
          This session is no longer available.
        </Text>
      </SafeAreaView>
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
        contentContainerStyle={styles.scrollContent}
      >
        <LinearGradient colors={['#423BD9', '#231D95']} style={styles.banner}>
          <SafeAreaView edges={['top']} style={styles.bannerBar}>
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

          <View style={styles.bannerText}>
            <Text style={styles.bannerEyebrow}>Upcoming Circle Session</Text>
            <Text style={styles.bannerTitle}>{session.title}</Text>
          </View>
        </LinearGradient>

        <View
          style={[
            styles.body,
            { backgroundColor: theme.bg },
            { backgroundColor: theme.bg },
          ]}
        >
          {!!session.privateTag && (
            <View style={styles.privateTag}>
              <Icon
                name="lock.fill"
                size={11}
                tintColor={colors.light.primary[600]}
              />
              <Text style={styles.privateTagText}>{session.privateTag}</Text>
            </View>
          )}

          <View style={styles.cardsRow}>
            <View
              style={[
                styles.infoCard,
                { backgroundColor: theme.surfaceAlt },
                { backgroundColor: theme.surfaceAlt },
              ]}
            >
              <Text style={[styles.infoLabel, { color: theme.textMuted }]}>
                Date
              </Text>
              <View style={styles.infoValueRow}>
                <Icon
                  name="calendar"
                  size={13}
                  tintColor={colors.light.primary[500]}
                />
                <Text style={[styles.infoValue, { color: theme.text }]}>
                  {session.date}
                </Text>
              </View>
            </View>
            <View
              style={[
                styles.infoCard,
                { backgroundColor: theme.surfaceAlt },
                { backgroundColor: theme.surfaceAlt },
              ]}
            >
              <Text style={[styles.infoLabel, { color: theme.textMuted }]}>
                Time
              </Text>
              <View style={styles.infoValueRow}>
                <Icon
                  name="clock"
                  size={13}
                  tintColor={colors.light.primary[500]}
                />
                <Text style={[styles.infoValue, { color: theme.text }]}>
                  {session.time}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.divider} />
          <Text style={[styles.sectionHeading, { color: theme.text }]}>
            Hosted by
          </Text>
          <View style={styles.hostRow}>
            <Avatar
              uri={session.host.avatarUrl}
              initials={initialsOf(session.host.name)}
              size="md"
            />
            <View>
              <Text style={[styles.hostName, { color: theme.text }]}>
                {session.host.name}
              </Text>
              {!!session.host.title && (
                <Text style={[styles.hostTitle, { color: theme.textMuted }]}>
                  {session.host.title}
                </Text>
              )}
            </View>
          </View>

          {!!session.description && (
            <>
              <View style={styles.divider} />
              <Text style={[styles.sectionHeading, { color: theme.text }]}>
                About this session
              </Text>
              <Text style={[styles.description, { color: theme.textMuted }]}>
                {session.description}
              </Text>
            </>
          )}

          <View style={styles.divider} />
          <Text style={[styles.sectionHeading, { color: theme.text }]}>
            {session.attendeeCount} Going
          </Text>
          <View style={styles.avatarStack}>
            {session.attendeeAvatars?.slice(0, 3).map((uri, i) => (
              <Avatar
                key={uri + i}
                uri={uri}
                size="sm"
                style={[
                  [styles.stackAvatar, { borderColor: theme.bg }],
                  i > 0 && styles.stackAvatarOverlap,
                ]}
              />
            ))}
            {session.attendeeCount > (session.attendeeAvatars?.length ?? 0) && (
              <View
                style={[
                  [styles.stackAvatar, { borderColor: theme.bg }],
                  styles.stackAvatarOverlap,
                  styles.overflowBadge,
                ]}
              >
                <Text style={styles.overflowBadgeText}>
                  +
                  {session.attendeeCount -
                    (session.attendeeAvatars?.length ?? 0)}
                </Text>
              </View>
            )}
          </View>

          {!!session.reminderLabel && (
            <>
              <View style={styles.divider} />
              <Text style={[styles.sectionHeading, { color: theme.text }]}>
                Reminder
              </Text>
              <Pressable
                style={[
                  styles.reminderRow,
                  { backgroundColor: theme.surfaceAlt },
                  { backgroundColor: theme.surfaceAlt },
                ]}
                accessibilityRole="button"
                onPress={() => comingSoon('Reminders')}
              >
                <View style={styles.reminderLeft}>
                  <Icon name="alarm" size={15} tintColor={theme.textMuted} />
                  <Text style={[styles.reminderText, { color: theme.textAlt }]}>
                    {session.reminderLabel}
                  </Text>
                </View>
                <Icon
                  name="chevron.right"
                  size={14}
                  tintColor={theme.textSoft}
                />
              </Pressable>
            </>
          )}
        </View>
      </ScrollView>

      <View style={[styles.footer, { borderTopColor: theme.border }]}>
        <Button
          title={session.isGoing ? 'Going' : 'RSVP'}
          onPress={() => comingSoon('RSVP')}
          icon={
            <Icon
              name="hand.thumbsup.fill"
              size={15}
              tintColor={colors.light.neutral.white}
            />
          }
          style={styles.goingButton}
        />
        <Button
          title="Add to calendar"
          onPress={() => comingSoon('Calendar export')}
          variant="secondary"
          icon={
            <Icon
              name="calendar.badge.plus"
              size={15}
              tintColor={colors.light.primary[500]}
            />
          }
          style={styles.calendarButton}
        />
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  emptyRoute: {
    padding: 20,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  banner: {
    minHeight: 200,
    justifyContent: 'space-between',
    paddingBottom: 24,
  },
  bannerBar: {
    flexDirection: 'row',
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
  bannerText: {
    paddingHorizontal: 20,
    marginTop: 24,
  },
  bannerEyebrow: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: 'rgba(255,255,255,0.7)',
    textTransform: 'uppercase',
  },
  bannerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.light.neutral.white,
    marginTop: 6,
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 20,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -20,
  },
  privateTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: colors.light.primary[50],
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    marginBottom: 16,
  },
  privateTagText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.light.primary[600],
  },
  cardsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  infoCard: {
    flex: 1,
    borderRadius: 14,
    padding: 14,
    gap: 6,
  },
  infoLabel: {
    fontSize: 12,
  },
  infoValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: colors.light.border,
    marginVertical: 18,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 12,
  },
  hostRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  hostName: {
    fontSize: 14,
    fontWeight: '700',
  },
  hostTitle: {
    fontSize: 12,
    marginTop: 1,
  },
  description: {
    fontSize: 14,
    lineHeight: 21,
  },
  avatarStack: {
    flexDirection: 'row',
  },
  stackAvatar: {
    borderWidth: 2,
  },
  stackAvatarOverlap: {
    marginLeft: -10,
  },
  overflowBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.light.primary[500],
    alignItems: 'center',
    justifyContent: 'center',
  },
  overflowBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.light.neutral.white,
  },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    padding: 14,
  },
  reminderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  reminderText: {
    fontSize: 14,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 12,
    borderTopWidth: 1,
  },
  goingButton: {
    flex: 1,
    borderRadius: 999,
  },
  calendarButton: {
    flex: 1,
    borderRadius: 999,
  },
})
