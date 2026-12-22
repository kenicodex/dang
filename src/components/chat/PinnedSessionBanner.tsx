import { useTheme } from '@/hooks/use-theme'
import { Pressable, StyleSheet, View } from 'react-native'
import { Icon } from '@/components/ui/Icon'

import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Text } from '@/components/ui/Text'
import { colors } from '@/theme/colors'
import type { CircleSession } from '@/types/chat'
import { initialsOf } from '@/lib/initials'

interface PinnedSessionBannerProps {
  session: CircleSession
  expanded: boolean
  onClose: () => void
  onPress: () => void
  onGoing?: () => void
  onAddToCalendar?: () => void
  onJoin?: () => void
}

const STATUS_COPY: Record<CircleSession['status'], string> = {
  upcoming: 'UPCOMING CIRCLE SESSION',
  starting_soon: 'STARTING SOON',
  live: 'LIVE NOW',
}

export function PinnedSessionBanner({
  session,
  expanded,
  onClose,
  onPress,
  onGoing,
  onAddToCalendar,
  onJoin,
}: PinnedSessionBannerProps) {
  const theme = useTheme()
  const isLive = session.status === 'live'

  return (
    <View>
      <View style={styles.pinnedBar}>
        <View style={styles.pinnedLabel}>
          <Icon name="pin.fill" size={11} tintColor={theme.danger} />
          <Text style={[styles.pinnedLabelText, { color: theme.danger }]}>
            Pinned
          </Text>
        </View>
        <Pressable onPress={expanded ? onClose : onPress} hitSlop={8}>
          <Text style={[styles.pinnedAction, { color: theme.textMuted }]}>
            {expanded ? 'close' : 'View'}
          </Text>
        </Pressable>
      </View>

      <Pressable
        style={[
          styles.card,
          isLive
            ? [styles.cardLive, { backgroundColor: theme.dangerSoft }]
            : { backgroundColor: theme.brandSoft },
        ]}
        onPress={expanded ? undefined : onPress}
      >
        <View style={styles.headerRow}>
          <View
            style={[
              styles.iconCircle,
              isLive && [
                styles.iconCircleLive,
                { backgroundColor: theme.danger },
              ],
            ]}
          >
            <Icon
              name="phone.fill"
              size={16}
              tintColor={
                isLive ? colors.light.neutral.white : colors.light.primary[600]
              }
            />
          </View>
          <View style={styles.headerText}>
            <View style={styles.statusRow}>
              {session.status !== 'upcoming' && (
                <View
                  style={[
                    styles.statusDot,
                    isLive && [
                      styles.statusDotLive,
                      { backgroundColor: theme.danger },
                    ],
                  ]}
                />
              )}
              <Text
                style={[
                  styles.statusLabel,
                  isLive && [styles.statusLabelLive, { color: theme.danger }],
                ]}
              >
                {STATUS_COPY[session.status]}
              </Text>
            </View>
            <Text
              style={[styles.title, { color: theme.text }]}
              numberOfLines={expanded ? 2 : 1}
            >
              {session.title}
            </Text>
          </View>
        </View>

        {expanded && (
          <>
            {session.status === 'upcoming' && (
              <View style={styles.metaRow}>
                <Icon name="calendar" size={13} tintColor={theme.textMuted} />
                <Text style={[styles.metaText, { color: theme.textMuted }]}>
                  {session.date} · {session.time}
                </Text>
              </View>
            )}
            {session.status === 'starting_soon' && (
              <View style={styles.metaRow}>
                <Icon name="clock" size={13} tintColor={theme.textMuted} />
                <Text style={[styles.metaText, { color: theme.textMuted }]}>
                  {session.startsInLabel}
                </Text>
              </View>
            )}
            {session.status !== 'live' && (
              <View style={styles.metaRow}>
                <Avatar
                  uri={session.host.avatarUrl}
                  initials={initialsOf(session.host.name)}
                  size="xs"
                />
                <Text style={[styles.metaText, { color: theme.textMuted }]}>
                  Hosted by {session.host.name}
                </Text>
              </View>
            )}

            {session.status === 'upcoming' && (
              <>
                <View style={styles.metaRow}>
                  <View style={styles.avatarStack}>
                    {session.attendeeAvatars?.slice(0, 2).map((uri, i) => (
                      <Avatar
                        key={uri + i}
                        uri={uri}
                        size="xs"
                        style={[
                          styles.stackAvatar,
                          i > 0 && styles.stackAvatarOverlap,
                        ]}
                      />
                    ))}
                  </View>
                  <Text style={[styles.metaText, { color: theme.textMuted }]}>
                    {session.attendeeCount} members attending
                  </Text>
                </View>
                <View style={styles.actionsRow}>
                  <Button
                    title="Going"
                    size="sm"
                    icon={
                      <Icon
                        name="hand.thumbsup.fill"
                        size={13}
                        tintColor={colors.light.neutral.white}
                      />
                    }
                    onPress={onGoing}
                    style={styles.goingButton}
                  />
                  <Button
                    title="Add to calendar"
                    size="sm"
                    variant="secondary"
                    icon={
                      <Icon
                        name="calendar.badge.plus"
                        size={13}
                        tintColor={colors.light.primary[500]}
                      />
                    }
                    onPress={onAddToCalendar}
                    style={styles.calendarButton}
                  />
                </View>
              </>
            )}

            {isLive && (
              <>
                <View style={styles.metaRow}>
                  <View style={styles.avatarStack}>
                    {session.liveAvatars?.slice(0, 2).map((uri, i) => (
                      <Avatar
                        key={uri + i}
                        uri={uri}
                        size="xs"
                        style={[
                          styles.stackAvatar,
                          i > 0 && styles.stackAvatarOverlap,
                        ]}
                      />
                    ))}
                  </View>
                  <Text style={[styles.metaText, { color: theme.textMuted }]}>
                    {session.liveLabel}
                  </Text>
                </View>
                <Button
                  title="Join Now"
                  onPress={onJoin}
                  style={[styles.joinButton, { backgroundColor: theme.danger }]}
                />
              </>
            )}
          </>
        )}
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  pinnedBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  pinnedLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  pinnedLabelText: {
    fontSize: 12,
    fontWeight: '700',
  },
  pinnedAction: {
    fontSize: 12,
    fontWeight: '600',
  },
  card: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 18,
    padding: 14,
  },
  cardLive: {
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.3)',
  },
  headerRow: {
    flexDirection: 'row',
    gap: 12,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.light.primary[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleLive: {},
  headerText: {
    flex: 1,
    gap: 2,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.light.primary[500],
  },
  statusDotLive: {},
  statusLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.light.primary[600],
    letterSpacing: 0.4,
  },
  statusLabelLive: {},
  title: {
    fontSize: 15,
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  metaText: {
    fontSize: 12,
    flexShrink: 1,
  },
  avatarStack: {
    flexDirection: 'row',
  },
  stackAvatar: {
    borderWidth: 1.5,
    borderColor: colors.light.primary[50],
  },
  stackAvatarOverlap: {
    marginLeft: -8,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  goingButton: {
    flex: 1,
    borderRadius: 999,
  },
  calendarButton: {
    flex: 1,
    borderRadius: 999,
  },
  joinButton: {
    marginTop: 14,
    borderRadius: 999,
  },
})
