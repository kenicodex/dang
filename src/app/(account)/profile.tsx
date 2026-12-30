import { comingSoon } from '@/components/ui/comingSoon'
import { LoadingState } from '@/components/ui/ContentState'
import { Icon } from '@/components/ui/Icon'
import { openImageViewer } from '@/components/ui/ImageViewer'
import { useTheme } from '@/hooks/use-theme'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useUserPosts, useUserReposts } from '@/api/hooks/posts.hooks'
import { useFollowers, useFollowing, useMe } from '@/api/hooks/users.hooks'
import { NO_PROFILE } from '@/components/account/profile.data'
import { PostCard } from '@/components/community'
import {
  postMediaUrls,
  toLegacyPost,
} from '@/components/community/postAdapters'
import { MemberListSheet } from '@/components/members/MemberListSheet'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { GlassView } from '@/components/ui/GlassView'
import { SwipeNestedScrollView, SwipeTabs } from '@/components/ui/SwipeTabs'
import { Text } from '@/components/ui/Text'
import { usePullToRefresh } from '@/hooks/usePullToRefresh'
import { initialsOf } from '@/lib/initials'
import { useAuthStore } from '@/store/useAuthStore'
import { colors } from '@/theme/colors'
import { shadows } from '@/theme/shadows'
import type { Post, PostModerationStatus } from '@/types/community'

type ProfileTab = 'posts' | 'reposts' | 'media'
type PostFilter = 'all' | PostModerationStatus

const POST_FILTERS: { value: PostFilter; label: string }[] = [
  { value: 'all', label: 'All Posts' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
]

/** Following / Followers: overlapping member avatars, the count, and its label below. */
function StatItem({
  members,
  count,
  label,
  onPress,
}: {
  members: { id: string; displayName: string; avatarUrl?: string | null }[]
  count: number
  label: string
  onPress: () => void
}) {
  const theme = useTheme()
  return (
    <Pressable
      style={styles.statItem}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`View ${label.toLowerCase()}`}
    >
      <View style={styles.statTop}>
        <View style={styles.statAvatars}>
          {members.slice(0, 2).map((member, i) => (
            <Avatar
              key={member.id}
              uri={member.avatarUrl ?? undefined}
              initials={initialsOf(member.displayName)}
              size="xs"
              style={
                i === 0
                  ? [styles.statAvatar, { borderColor: theme.bg }]
                  : [
                      styles.statAvatar,
                      styles.statAvatarOverlap,
                      { borderColor: theme.bg },
                    ]
              }
            />
          ))}
        </View>
        <Text style={[styles.statNumber, { color: theme.text }]}>
          {formatCount(count)}
        </Text>
      </View>
      <Text style={[styles.statText, { color: theme.textMuted }]}>{label}</Text>
    </Pressable>
  )
}

const COVER_HEIGHT = 300
const AVATAR_OVERLAP = 48

function formatCount(n: number) {
  n = Number.isFinite(n) ? n : 0
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`
  return String(n)
}

function formatJoined(date: Date | undefined) {
  if (!date || Number.isNaN(date.getTime())) return 'recently'
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
  }).format(date)
}

export default function ProfileScreen() {
  const theme = useTheme()
  const { refreshControl } = usePullToRefresh()
  useMe()
  const authUser = useAuthStore((s) => s.user)
  const profile = authUser ?? NO_PROFILE
  const { data: followers = [], isLoading: followersLoading } = useFollowers(
    profile.id,
  )
  const { data: following = [], isLoading: followingLoading } = useFollowing(
    profile.id,
  )
  const [listSheet, setListSheet] = useState<'followers' | 'following' | null>(
    null,
  )
  const [tab, setTab] = useState<ProfileTab>('posts')
  const [postFilter, setPostFilter] = useState<PostFilter>('all')

  const { data: postsPage, isLoading: postsLoading } = useUserPosts(
    profile.id,
    {
      tab: 'posts',
    },
  )
  const { data: mediaPage, isLoading: mediaLoading } = useUserPosts(
    profile.id,
    {
      tab: 'media',
    },
  )
  const { data: reposts = [], isLoading: repostsLoading } = useUserReposts(
    profile.id,
  )

  const profilePosts = (postsPage?.items ?? []).map((post) =>
    toLegacyPost(post),
  )
  const visiblePosts =
    postFilter === 'all'
      ? profilePosts
      : profilePosts.filter((post) => post.moderationStatus === postFilter)
  const profileReposts = reposts.map((repost) => ({
    id: repost.id,
    comment: repost.comment,
    post: toLegacyPost(repost.post),
  }))
  const profileMedia = (mediaPage?.items ?? []).flatMap((post) =>
    postMediaUrls(post).map((url, index) => ({
      id: `${post.id}-${index}`,
      url,
      type:
        post.contentType === 'VIDEO' ? ('video' as const) : ('image' as const),
    })),
  )

  const handlePostPress = (post: Post) =>
    router.push(`/(community)/thread/${post.id}`)

  const headerEl = (
    <View>
      <>
        <View style={styles.coverWrap}>
          {profile.coverImageUrl ? (
            <Image
              source={{ uri: profile.coverImageUrl }}
              style={styles.cover}
              contentFit="cover"
            />
          ) : (
            // No cover photo yet: show the brand gradient so the header is not blank.
            <LinearGradient
              colors={[colors.light.primary[500], colors.light.primary[300]]}
              style={styles.cover}
            />
          )}
          <LinearGradient
            colors={['rgba(255,255,255,0)', theme.bg]}
            style={styles.coverFade}
          />

          <SafeAreaView edges={['top']} style={styles.coverBar}>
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
            <GlassView
              style={styles.circleButtonGlass}
              radius="full"
              glassEffectStyle="clear"
              isInteractive
            >
              <Pressable
                style={styles.circleButtonInner}
                onPress={() => router.push('/(community)/search')}
                accessibilityRole="button"
                accessibilityLabel="Search"
              >
                <Icon
                  name="magnifyingglass"
                  size={16}
                  tintColor={colors.light.neutral.white}
                />
              </Pressable>
            </GlassView>
          </SafeAreaView>

          <View
            style={[
              styles.avatarWrap,
              { backgroundColor: theme.bg },
              { backgroundColor: theme.bg },
            ]}
          >
            <Avatar
              uri={profile.avatarUrl}
              initials={initialsOf(profile.displayName)}
              size="xl"
            />
          </View>
        </View>

        <View style={styles.body}>
          <View style={styles.identityRow}>
            <View style={styles.identityText}>
              <Text variant="h2" style={styles.name}>
                {profile.displayName}
              </Text>
              <Text style={[styles.handle, { color: theme.textMuted }]}>
                {profile.handle}
              </Text>
            </View>
            <View style={styles.statsRow}>
              <StatItem
                members={following}
                count={following.length}
                label="Following"
                onPress={() => setListSheet('following')}
              />
              <StatItem
                members={followers}
                count={followers.length}
                label="Followers"
                onPress={() => setListSheet('followers')}
              />
            </View>
          </View>

          <MemberListSheet
            visible={listSheet === 'followers'}
            onClose={() => setListSheet(null)}
            title="Followers"
            members={followers}
            isLoading={followersLoading}
            emptyTitle="No followers yet"
          />
          <MemberListSheet
            visible={listSheet === 'following'}
            onClose={() => setListSheet(null)}
            title="Following"
            members={following}
            isLoading={followingLoading}
            emptyTitle="Not following anyone yet"
          />

          {!!profile.bio && (
            <Text style={[styles.bio, { color: theme.textAlt }]}>
              {profile.bio}
            </Text>
          )}

          <View style={styles.metaRow}>
            {!!profile.website && (
              <View style={styles.metaItem}>
                <Icon name="link" size={13} tintColor={theme.textSoft} />
                <Text style={[styles.metaText, { color: theme.textSoft }]}>
                  {profile.website}
                </Text>
              </View>
            )}
            {!!profile.location && (
              <View style={styles.metaItem}>
                <Icon name="mappin" size={13} tintColor={theme.textSoft} />
                <Text style={[styles.metaText, { color: theme.textSoft }]}>
                  {profile.location}
                </Text>
              </View>
            )}
            <View style={styles.metaItem}>
              <Icon name="calendar" size={13} tintColor={theme.textSoft} />
              <Text style={[styles.metaText, { color: theme.textSoft }]}>
                Joined {formatJoined(profile.createdAt)}
              </Text>
            </View>
          </View>

          <View style={styles.actionsRow}>
            <Button
              title="Edit Profile"
              icon={
                <Icon
                  name="pencil"
                  size={15}
                  tintColor={colors.light.neutral.white}
                />
              }
              style={styles.editButton}
              onPress={() => router.push('/(account)/profile/edit')}
            />
            <Pressable
              style={[
                styles.shareButton,
                { backgroundColor: theme.surface },
                { backgroundColor: theme.surface },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Share profile"
              onPress={() => comingSoon('Sharing profiles')}
            >
              <Icon name="paperplane" size={17} tintColor={theme.text} />
            </Pressable>
          </View>
        </View>
      </>
    </View>
  )

  return (
    // No top inset: the cover runs under the status bar; the buttons on it add their own inset.
    <SafeAreaView
      edges={[]}
      style={[
        styles.root,
        { backgroundColor: theme.bg },
        { backgroundColor: theme.bg },
      ]}
    >
      <SwipeTabs
        header={headerEl}
        tabs={[
          { value: 'posts', label: 'Posts', icon: 'pencil' },
          { value: 'reposts', label: 'Reposts', icon: 'arrow.2.squarepath' },
          { value: 'media', label: 'Media', icon: 'photo.on.rectangle' },
        ]}
        value={tab}
        onChange={setTab}
        style={styles.tabsRow}
        scrollProps={{
          refreshControl: refreshControl,
          contentContainerStyle: styles.scrollContent,
        }}
      >
        {(page) => (
          <>
            <View style={styles.tabContent}>
              {page === 'posts' && (
                <SwipeNestedScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.filterRow}
                >
                  {POST_FILTERS.map((f) => {
                    const active = postFilter === f.value
                    return (
                      <Pressable
                        key={f.value}
                        onPress={() => setPostFilter(f.value)}
                        style={[
                          styles.filterChip,
                          { backgroundColor: theme.surface },
                          active && styles.filterChipActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.filterLabel,
                            {
                              color: active
                                ? colors.light.neutral.white
                                : theme.text,
                            },
                          ]}
                        >
                          {f.label}
                        </Text>
                      </Pressable>
                    )
                  })}
                </SwipeNestedScrollView>
              )}
              {page === 'posts' &&
                (postsLoading ? (
                  <LoadingState variant="card" count={2} />
                ) : visiblePosts.length === 0 ? (
                  <EmptyState title="No post yet 🌱" />
                ) : (
                  visiblePosts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      onPress={() => handlePostPress(post)}
                    />
                  ))
                ))}

              {page === 'reposts' &&
                (repostsLoading ? (
                  <LoadingState variant="card" count={2} />
                ) : profileReposts.length === 0 ? (
                  <EmptyState title="No reposts yet" />
                ) : (
                  profileReposts.map((repost) => (
                    <View key={repost.id} style={styles.repostWrap}>
                      <View style={styles.repostLabelRow}>
                        <Icon
                          name="arrow.2.squarepath"
                          size={13}
                          tintColor={theme.textSoft}
                        />
                        <Text
                          style={[
                            styles.repostLabel,
                            { color: theme.textSoft },
                          ]}
                        >
                          Reposted
                        </Text>
                      </View>
                      {repost.comment ? (
                        <Text
                          style={[styles.repostComment, { color: theme.text }]}
                        >
                          {repost.comment}
                        </Text>
                      ) : null}
                      <PostCard
                        post={repost.post}
                        onPress={() => handlePostPress(repost.post)}
                      />
                    </View>
                  ))
                ))}

              {page === 'media' &&
                (mediaLoading ? (
                  <LoadingState variant="card" count={2} />
                ) : profileMedia.length === 0 ? (
                  <EmptyState title="No media yet" />
                ) : (
                  <View style={styles.mediaGrid}>
                    {profileMedia.map((item) => (
                      <View
                        key={item.id}
                        style={[
                          styles.mediaTile,
                          { backgroundColor: theme.surfaceAlt },
                          { backgroundColor: theme.surfaceAlt },
                        ]}
                      >
                        <Pressable
                          style={styles.mediaImage}
                          accessibilityRole="image"
                          accessibilityLabel="Open image"
                          onPress={() =>
                            item.type === 'image' &&
                            openImageViewer(
                              profileMedia
                                .filter((m) => m.type === 'image')
                                .map((m) => m.url),
                              profileMedia
                                .filter((m) => m.type === 'image')
                                .findIndex((m) => m.id === item.id),
                            )
                          }
                        >
                          <Image
                            source={{ uri: item.url }}
                            style={styles.mediaImage}
                            contentFit="cover"
                          />
                        </Pressable>
                        {item.type === 'video' && (
                          <View style={styles.mediaPlayBadge}>
                            <Icon
                              name="play.fill"
                              size={12}
                              tintColor={colors.light.neutral.white}
                            />
                          </View>
                        )}
                      </View>
                    ))}
                  </View>
                ))}
            </View>
          </>
        )}
      </SwipeTabs>

      <Pressable
        style={styles.fab}
        onPress={() => router.push('/(community)/create-post')}
      >
        <Icon
          name="plus"
          size={22}
          tintColor={colors.light.neutral.white}
          weight="bold"
        />
      </Pressable>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  coverActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  root: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  coverWrap: {
    height: COVER_HEIGHT + AVATAR_OVERLAP,
  },
  cover: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: COVER_HEIGHT,
  },
  coverFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: AVATAR_OVERLAP,
    height: 110,
  },
  coverBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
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
  avatarWrap: {
    position: 'absolute',
    left: 20,
    top: COVER_HEIGHT - AVATAR_OVERLAP,
    padding: 4,
    borderRadius: 999,
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  name: {
    fontSize: 22,
  },
  handle: {
    fontSize: 14,
    marginTop: 2,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  identityText: {
    flex: 1,
    marginRight: 12,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 18,
  },
  statItem: {
    alignItems: 'center',
    gap: 2,
  },
  statTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 4,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
  },
  filterChipActive: {
    backgroundColor: colors.light.primary[500],
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  statAvatars: {
    flexDirection: 'row',
  },
  statAvatar: {
    borderWidth: 1.5,
  },
  statAvatarOverlap: {
    marginLeft: -8,
  },
  statText: {
    fontSize: 13,
  },
  statNumber: {
    fontSize: 15,
    fontWeight: '700',
  },
  bio: {
    fontSize: 15,
    lineHeight: 21,
    marginTop: 14,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    marginTop: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    fontSize: 13,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 18,
  },
  editButton: {
    flex: 1,
    borderRadius: 999,
    backgroundColor: colors.light.primary[500],
  },
  shareButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsRow: {
    paddingHorizontal: 20,
    marginTop: 22,
  },
  tabContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 4,
  },
  repostComment: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 6,
  },
  repostWrap: {
    marginBottom: 4,
  },
  repostLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginLeft: 12,
    marginBottom: 6,
  },
  repostLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  mediaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  mediaTile: {
    width: '32.5%',
    aspectRatio: 1,
    borderRadius: 4,
    overflow: 'hidden',
  },
  mediaImage: {
    width: '100%',
    height: '100%',
  },
  mediaPlayBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.light.primary[500],
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.lg,
  },
})
