import { ApiError } from '@/api/client'
import { useTheme } from '@/hooks/use-theme'
import { Image } from 'expo-image'
import { SwipeNestedScrollView } from '@/components/ui/SwipeTabs'
import { LinearGradient } from 'expo-linear-gradient'
import { router } from 'expo-router'
import { useMemo, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'

import { useJourneyToday } from '@/api/hooks/journey.hooks'
import { useCourses } from '@/api/hooks/learning.hooks'
import { useSpaces } from '@/api/hooks/spaces.hooks'
import { useCheckInMutation } from '@/api/hooks/streaks.hooks'
import { useRecommendations } from '@/api/hooks/users.hooks'
import { API_MOOD, moodKeyFromApi, type MoodKey } from '@/components/home/moods'
import { Avatar } from '@/components/ui/Avatar'
import { Icon } from '@/components/ui/Icon'
import { PeopleNearbySkeleton } from '@/components/ui/LoadingScreens'
import { Text } from '@/components/ui/Text'
import { initialsOf } from '@/lib/initials'
import { useUIStore } from '@/store/useUIStore'
import { colors } from '@/theme/colors'

const MOODS: { key: MoodKey; emoji: string; label: string }[] = [
  { key: 'great', emoji: '😊', label: 'great' },
  { key: 'good', emoji: '🙂', label: 'good' },
  { key: 'okay', emoji: '😐', label: 'okay' },
  { key: 'low', emoji: '😔', label: 'low' },
  { key: 'grateful', emoji: '🤗', label: 'grateful' },
]

const SPACE_COLORS = [
  colors.light.primary[500],
  colors.light.semantic.success,
  colors.light.semantic.warning,
  colors.light.semantic.info,
]

/** The Dang Hub tab: trending space, daily check-in, people, the latest course and your spaces. */
export function DangHub() {
  const theme = useTheme()
  const { data: spacesPage } = useSpaces()
  // The spaces you have joined come from the server, not from a local list.
  const { data: minePage, isPending: mineLoading } = useSpaces({ tab: 'mine' })
  const { data: matchesData, isLoading: matchesLoading } = useRecommendations()
  const { data: coursesPage } = useCourses()
  const { data: today } = useJourneyToday()
  const checkIn = useCheckInMutation()
  const showToast = useUIStore((s) => s.showToast)
  const [pickedMood, setPickedMood] = useState<MoodKey | null>(null)
  // A tap this visit wins; otherwise show the mood already saved today.
  const mood = pickedMood ?? moodKeyFromApi(today?.mood)

  const chooseMood = (key: MoodKey) => {
    setPickedMood(key)
    checkIn.mutate(
      { mood: API_MOOD[key] },
      {
        onError: (error) => {
          setPickedMood(null)
          // Show the server's reason when it gives one, so a failed save can be diagnosed.
          const reason =
            error instanceof ApiError && error.message
              ? ` (${error.message})`
              : ''
          showToast(
            `Could not save your mood. Please try again.${reason}`,
            'error',
          )
        },
      },
    )
  }

  // Any value can be missing or the wrong shape, so each list is checked before use.
  const spaces = useMemo(
    () =>
      Array.isArray(spacesPage?.items)
        ? spacesPage.items.filter((s) => !!s?.id)
        : [],
    [spacesPage],
  )
  const matches = useMemo(
    () => (Array.isArray(matchesData) ? matchesData : []),
    [matchesData],
  )
  const trending = useMemo(
    () =>
      [...spaces].sort(
        (a, b) => (b.memberCount ?? 0) - (a.memberCount ?? 0),
      )[0],
    [spaces],
  )
  // The API lists oldest first, so sort newest first, the same as the spaces tab.
  const mySpaces = useMemo(
    () =>
      (Array.isArray(minePage?.items)
        ? minePage.items.filter((s) => !!s?.id)
        : []
      ).sort(
        (a, b) =>
          (new Date(b.createdAt).getTime() || 0) -
          (new Date(a.createdAt).getTime() || 0),
      ),
    [minePage],
  )
  // Every recommendation with a profile. Location is optional, so it isn't a filter.
  const recommended = matches.filter((m) => !!m?.profile?.id).slice(0, 8)
  const latestCourse = Array.isArray(coursesPage)
    ? coursesPage.find((c) => !!c?.id)
    : undefined

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.content}
    >
      {trending && (
        <LinearGradient
          colors={[theme.success, '#1B5E20']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.trending}
        >
          <Text style={styles.kicker}>TRENDING</Text>
          <View style={styles.trendingRow}>
            <View style={styles.trendingIcon}>
              <Text style={styles.trendingEmoji}>{trending.emoji || '👥'}</Text>
            </View>
            <View style={styles.trendingText}>
              <Text style={styles.trendingTitle} numberOfLines={1}>
                {trending.name}
              </Text>
              <Text style={styles.trendingMeta} numberOfLines={1}>
                {(trending.memberCount ?? 0).toLocaleString()} members now
              </Text>
            </View>
            <Pressable
              style={styles.joinButton}
              onPress={() => router.push(`/(community)/channel/${trending.id}`)}
            >
              <Text style={styles.joinText}>Join Space</Text>
            </Pressable>
          </View>
        </LinearGradient>
      )}

      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface },
          { backgroundColor: theme.surface },
        ]}
      >
        <Text style={[styles.kickerDark, { color: theme.textSoft }]}>
          DAILY CHECK IN
        </Text>
        <Text style={[styles.cardTitle, { color: theme.text }]}>
          How are you feeling today?
        </Text>
        <View style={styles.moodRow}>
          {MOODS.map((m) => {
            const selected = mood === m.key
            return (
              <Pressable
                key={m.key}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => chooseMood(m.key)}
                style={[
                  styles.mood,
                  selected && { backgroundColor: theme.brandSoft },
                ]}
              >
                <Text style={styles.moodEmoji}>{m.emoji}</Text>
                <Text style={[styles.moodLabel, { color: theme.textSoft }]}>
                  {m.label}
                </Text>
              </Pressable>
            )
          })}
        </View>
        {mood && <Text style={styles.thanks}>Thanks for checking in.</Text>}
      </View>

      {latestCourse && (
        <>
          <SectionHeader title="Courses" />
          <Pressable
            style={[
              styles.courseCard,
              { backgroundColor: theme.surface },
              { backgroundColor: theme.surface },
            ]}
            onPress={() => router.push(`/(learning)/course/${latestCourse.id}`)}
          >
            <View style={styles.courseText}>
              <Text style={[styles.kickerDark, { color: theme.textSoft }]}>
                VIDEO · NEW
              </Text>
              <Text style={[styles.courseTitle, { color: theme.text }]}>
                {latestCourse.title}
              </Text>
              <View style={styles.durationChip}>
                <Text
                  style={[styles.durationText, { color: colors.light.text }]}
                >
                  {latestCourse.duration} watch
                </Text>
              </View>
            </View>
            <View style={styles.courseThumb}>
              {latestCourse.coverUrl ? (
                <Image
                  source={{ uri: latestCourse.coverUrl }}
                  style={styles.thumbImage}
                  contentFit="cover"
                />
              ) : (
                <Icon
                  name="video.fill"
                  size={22}
                  tintColor={colors.light.neutral.white}
                />
              )}
            </View>
          </Pressable>
        </>
      )}

      <SectionHeader
        title="Your spaces"
        onSeeAll={() =>
          router.navigate({ pathname: '/community', params: { tab: 'mine' } })
        }
      />
      {mySpaces.length > 0 ? (
        <SwipeNestedScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.row}
        >
          {mySpaces.map((space) => (
            <Pressable
              key={space.id}
              style={styles.spaceCard}
              onPress={() => router.push(`/(community)/channel/${space.id}`)}
            >
              {space.coverImageUrl ? (
                <Image
                  source={{ uri: space.coverImageUrl }}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                />
              ) : (
                <View
                  style={[
                    StyleSheet.absoluteFill,
                    styles.spacePlaceholder,
                    { backgroundColor: theme.bgAlt },
                  ]}
                >
                  <Icon name="photo" size={28} tintColor={theme.textMuted} />
                </View>
              )}
              <LinearGradient
                colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.5)']}
                style={StyleSheet.absoluteFill}
                pointerEvents="none"
              />
              <Text style={styles.spaceName} numberOfLines={2}>
                {space.name}
              </Text>
              <Text style={styles.spaceMeta}>
                {(space.memberCount ?? 0).toLocaleString()} members
              </Text>
            </Pressable>
          ))}
        </SwipeNestedScrollView>
      ) : (
        <Text style={[styles.spacesEmpty, { color: theme.textMuted }]}>
          {mineLoading
            ? 'Loading your spaces…'
            : 'Join a space to see it here.'}
        </Text>
      )}
      {matchesLoading && <PeopleNearbySkeleton page={false} />}
      {!matchesLoading && recommended.length > 0 && (
        <>
          <SectionHeader
            title="Recommended for you"
            onSeeAll={() => router.push('/(community)/sisters')}
          />
          <SwipeNestedScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.row}
          >
            {recommended.map((match) => (
              <Pressable
                key={match.profile.id}
                style={[
                  styles.personCard,
                  { backgroundColor: theme.surface },
                  { backgroundColor: theme.surface },
                ]}
                onPress={() =>
                  router.push(`/(community)/profile/${match.profile.id}`)
                }
              >
                <Avatar
                  uri={match.profile.avatarUrl}
                  initials={initialsOf(match.profile.displayName)}
                  size="lg"
                />
                <Text
                  style={[styles.personName, { color: theme.text }]}
                  numberOfLines={1}
                >
                  {match.profile.displayName}
                </Text>
                {!!match.profile.occupation && (
                  <Text
                    style={[styles.personRole, { color: theme.textSoft }]}
                    numberOfLines={1}
                  >
                    {match.profile.occupation}
                  </Text>
                )}
                {!!match.profile.location && (
                  <View style={styles.locationChip}>
                    <Icon
                      name="mappin"
                      size={10}
                      tintColor={colors.light.primary[500]}
                    />
                    <Text style={styles.locationText} numberOfLines={1}>
                      {match.profile.location}
                    </Text>
                  </View>
                )}
              </Pressable>
            ))}
          </SwipeNestedScrollView>
        </>
      )}
    </ScrollView>
  )
}

function SectionHeader({
  title,
  onSeeAll,
}: {
  title: string
  onSeeAll?: () => void
}) {
  const theme = useTheme()
  return (
    <View style={styles.sectionHeader}>
      <Text style={[styles.sectionTitle, { color: theme.text }]}>{title}</Text>
      {onSeeAll && (
        <Pressable onPress={onSeeAll} hitSlop={8}>
          <Text style={styles.seeAll}>see all</Text>
        </Pressable>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  spacesEmpty: {
    fontSize: 14,
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 120,
    gap: 16,
  },
  kicker: {
    fontSize: 11,
    letterSpacing: 1,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '600',
  },
  kickerDark: {
    fontSize: 11,
    letterSpacing: 1,
    fontWeight: '600',
  },
  trending: {
    borderRadius: 20,
    padding: 18,
    gap: 10,
  },
  trendingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  trendingIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  trendingEmoji: {
    fontSize: 20,
  },
  trendingText: {
    flex: 1,
  },
  trendingTitle: {
    color: colors.light.neutral.white,
    fontWeight: '500',
    fontSize: 15,
  },
  trendingMeta: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12,
  },
  joinButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  joinText: {
    color: colors.light.neutral.white,
    fontWeight: '600',
    fontSize: 13,
  },
  card: {
    borderRadius: 20,
    padding: 18,
    gap: 6,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '500',
  },
  moodRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  mood: {
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderRadius: 12,
    gap: 4,
  },
  moodEmoji: {
    fontSize: 28,
  },
  moodLabel: {
    fontSize: 11,
  },
  thanks: {
    fontSize: 12,
    color: colors.light.primary[500],
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '500',
  },
  seeAll: {
    color: colors.light.primary[500],
    fontSize: 13,
  },
  row: {
    gap: 12,
    paddingRight: 20,
  },
  personCard: {
    width: 140,
    alignItems: 'center',
    padding: 14,
    borderRadius: 18,
    gap: 4,
  },
  personName: {
    fontWeight: '500',
    marginTop: 4,
  },
  personRole: {
    fontSize: 12,
  },
  locationChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: colors.light.primary[50],
    marginTop: 4,
  },
  locationText: {
    fontSize: 11,
    color: colors.light.primary[500],
  },
  courseCard: {
    flexDirection: 'row',
    borderRadius: 20,
    overflow: 'hidden',
  },
  courseText: {
    flex: 1,
    padding: 16,
    gap: 6,
  },
  courseTitle: {
    fontSize: 16,
    fontWeight: '500',
  },
  durationChip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: colors.light.surfaceAlt ?? colors.light.primary[50],
    marginTop: 4,
  },
  durationText: {
    fontSize: 12,
  },
  courseThumb: {
    width: 110,
    backgroundColor: '#C8704B',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbImage: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  spaceCard: {
    width: 150,
    height: 130,
    borderRadius: 18,
    padding: 14,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    backgroundColor: colors.light.primary[500],
  },
  spacePlaceholder: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  spaceName: {
    color: colors.light.neutral.white,
    fontWeight: '500',
    fontSize: 15,
  },
  spaceMeta: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12,
  },
})
