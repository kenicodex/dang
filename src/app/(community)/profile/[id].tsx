import { GlassView } from '@/components/ui/GlassView'
import { Icon } from '@/components/ui/Icon'
import { openImageViewer } from '@/components/ui/ImageViewer'
import { comingSoon } from '@/components/ui/comingSoon'
import { useTheme } from '@/hooks/use-theme'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { router, useLocalSearchParams } from 'expo-router'
import { useMemo, useState } from 'react'
import { Linking, Pressable, StyleSheet, View } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'

import { ApiError } from '@/api/client'
import { useStartDirectMessage } from '@/api/hooks/chat.hooks'
import { useUserPosts, useUserReposts } from '@/api/hooks/posts.hooks'
import { useSpaces } from '@/api/hooks/spaces.hooks'
import {
  useFollowMemberMutation,
  useMemberProfile,
  useUnfollowMemberMutation,
} from '@/api/hooks/users.hooks'
import { PostCard } from '@/components/community/PostCard'
import {
  postMediaUrls,
  toLegacyPost,
} from '@/components/community/postAdapters'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { LoadingState } from '@/components/ui/ContentState'
import { ProfileSkeleton } from '@/components/ui/LoadingScreens'
import { PageError } from '@/components/ui/PageStates'
import { SwipeTabs } from '@/components/ui/SwipeTabs'
import { Text } from '@/components/ui/Text'
import { usePullToRefresh } from '@/hooks/usePullToRefresh'
import { initialsOf } from '@/lib/initials'
import { useAuthStore } from '@/store/useAuthStore'
import { useCommunityStore } from '@/store/useCommunityStore'
import { useUIStore } from '@/store/useUIStore'
import { colors } from '@/theme/colors'

type ProfileTab = 'posts' | 'replies' | 'media' | 'reposts'

export default function ProfileScreen() {
  const theme = useTheme()
  const { refreshControl } = usePullToRefresh()
  const insets = useSafeAreaInsets()
  const { id } = useLocalSearchParams<{ id: string }>()
  const {
    data: member,
    isLoading: memberLoading,
    isError: memberError,
    refetch: refetchMember,
  } = useMemberProfile(id ?? '')
  const { data: spacesPage } = useSpaces()
  const { data: postsPage, isLoading: postsLoading } = useUserPosts(id ?? '', {
    tab: 'posts',
  })
  const { data: repliesPage, isLoading: repliesLoading } = useUserPosts(
    id ?? '',
    {
      tab: 'replies',
    },
  )
  const { data: mediaPage, isLoading: mediaLoading } = useUserPosts(id ?? '', {
    tab: 'media',
  })
  const { data: repostsData = [] } = useUserReposts(id ?? '')
  const [tab, setTab] = useState<ProfileTab>('posts')

  const joinedSpaceIds = useCommunityStore((s) => s.joinedSpaceIds)
  const currentUserId = useAuthStore((s) => s.user?.id)
  const showToast = useUIStore((s) => s.showToast)
  const startDirectMessage = useStartDirectMessage()
  const openDirectChat = () => {
    if (!member || startDirectMessage.isPending) return
    startDirectMessage.mutate(member.id, {
      onSuccess: (channel) =>
        router.push(`/(chat)/thread/${channel.channelId}`),
      onError: (e) =>
        showToast(
          e instanceof ApiError ? e.message : "Couldn't start that chat.",
          'error',
        ),
    })
  }
  const isSelf = !!member && member.id === currentUserId
  const followMutation = useFollowMemberMutation()
  const unfollowMutation = useUnfollowMemberMutation()
  const followBusy = followMutation.isPending || unfollowMutation.isPending

  const isFollowing = !!member?.isFollowedByMe
  const toggleFollow = () => {
    if (!member || followBusy) return
    if (isFollowing) unfollowMutation.mutate(member.id)
    else followMutation.mutate(member.id)
  }
  const locationText =
    [member?.city, member?.country].filter(Boolean).join(', ') ||
    member?.location
  const joinedText = (() => {
    if (!member?.joinedAt) return ''
    const date = new Date(member.joinedAt)
    if (Number.isNaN(date.getTime())) return ''
    return `Joined ${date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}`
  })()
  const workText = [member?.jobTitle, member?.industry]
    .filter(Boolean)
    .join(' · ')
  const profileLinks = member?.links?.length
    ? member.links
    : member?.websiteUrl
      ? [member.websiteUrl]
      : []

  const commonSpaceCount = useMemo(() => {
    if (!member) return 0
    return (spacesPage?.items ?? []).filter(
      (space) =>
        joinedSpaceIds.includes(space.id) &&
        !!member.joinedSpaceIds?.includes(space.id),
    ).length
  }, [member, joinedSpaceIds, spacesPage])

  const posts = useMemo(
    () => (postsPage?.items ?? []).map((post) => toLegacyPost(post)),
    [postsPage],
  )
  const replies = useMemo(
    () => (repliesPage?.items ?? []).map((post) => toLegacyPost(post)),
    [repliesPage],
  )
  // A repost whose original post was deleted comes back without it, so skip those rows.
  const reposts = useMemo(
    () =>
      repostsData
        .filter((repost) => !!repost.post)
        .map((repost) => ({
          id: repost.id,
          comment: repost.comment,
          post: toLegacyPost(repost.post),
        })),
    [repostsData],
  )
  const media = useMemo(
    () =>
      (mediaPage?.items ?? []).flatMap((post) =>
        postMediaUrls(post).map((url, index) => ({
          id: `${post.id}-${index}`,
          url,
          isVideo: post.contentType === 'VIDEO',
        })),
      ),
    [mediaPage],
  )

  if (memberLoading) {
    return <ProfileSkeleton />
  }

  if (memberError) {
    return (
      <PageError
        title="Couldn't load this profile"
        description="Check your connection and try again."
        onRetry={() => void refetchMember()}
      />
    )
  }

  if (!member) {
    return (
      <SafeAreaView
        style={[
          styles.safeArea,
          { backgroundColor: theme.bg },
          { backgroundColor: theme.bg },
        ]}
        edges={['top']}
      >
        <View style={styles.headerButtons}>
          <Pressable
            style={styles.iconButton}
            onPress={() => router.back()}
            hitSlop={8}
          >
            <Icon name="chevron.left" size={18} tintColor={theme.text} />
          </Pressable>
        </View>
        <Text style={[styles.empty, { color: theme.textMuted }]}>
          This profile is no longer available.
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
      edges={[]}
    >
      <SwipeTabs
        tabs={[
          { value: 'posts', label: 'Posts' },
          { value: 'replies', label: 'Replies' },
          { value: 'media', label: 'Media' },
          { value: 'reposts', label: 'Reposts' },
        ]}
        value={tab}
        onChange={setTab}
        style={styles.tabs}
        scrollProps={{ refreshControl: refreshControl }}
        header={
          <>
            <View style={styles.coverWrap}>
              {member.coverImageUrl ? (
                <Image
                  source={{ uri: member.coverImageUrl }}
                  style={styles.cover}
                  contentFit="cover"
                />
              ) : (
                <LinearGradient
                  colors={[
                    colors.light.primary[400],
                    colors.light.primary[700],
                  ]}
                  style={styles.cover}
                />
              )}
              <LinearGradient
                colors={['rgba(255,255,255,0)', theme.bg]}
                style={styles.coverFade}
              />
              <View style={[styles.coverHeader, { top: insets.top + 8 }]}>
                <GlassButton
                  icon="chevron.left"
                  label="Back"
                  onPress={() => router.back()}
                />
                <View style={styles.coverHeaderRight}>
                  <GlassButton
                    icon="magnifyingglass"
                    label="Search"
                    onPress={() => router.push('/(community)/sisters-search')}
                  />
                  <GlassButton
                    icon="ellipsis"
                    label="More options"
                    onPress={() => comingSoon('More options')}
                  />
                </View>
              </View>
            </View>

            <View style={[styles.body, styles.headerBody]}>
              <View
                style={[
                  styles.avatarWrap,
                  { backgroundColor: theme.bg },
                  { backgroundColor: theme.bg },
                ]}
              >
                <Avatar
                  uri={member.avatarUrl}
                  initials={initialsOf(member.displayName)}
                  size="xl"
                  ring
                />
              </View>
              <View style={styles.nameRow}>
                <Text style={[styles.name, { color: theme.text }]}>
                  {member.displayName}
                </Text>
                {member.isVerified && (
                  <Icon
                    name="checkmark.seal.fill"
                    size={16}
                    tintColor={colors.light.primary[500]}
                  />
                )}
              </View>
              <Text style={[styles.handle, { color: theme.textMuted }]}>
                {member.handle}
              </Text>

              <View style={styles.statsRow}>
                <Pressable
                  style={styles.statItem}
                  onPress={() =>
                    router.push(`/(community)/profile/${member.id}/following`)
                  }
                >
                  <Text style={[styles.statCount, { color: theme.text }]}>
                    {member.followingCount ?? 0}
                  </Text>
                  <Text style={[styles.statLabel, { color: theme.textMuted }]}>
                    Following
                  </Text>
                </Pressable>
                <Pressable
                  style={styles.statItem}
                  onPress={() =>
                    router.push(`/(community)/profile/${member.id}/followers`)
                  }
                >
                  <Text style={[styles.statCount, { color: theme.text }]}>
                    {member.followerCount ?? 0}
                  </Text>
                  <Text style={[styles.statLabel, { color: theme.textMuted }]}>
                    Followers
                  </Text>
                </Pressable>
                <View style={styles.statItem}>
                  <Text style={[styles.statCount, { color: theme.text }]}>
                    {member.postCount ?? 0}
                  </Text>
                  <Text style={[styles.statLabel, { color: theme.textMuted }]}>
                    Posts
                  </Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={[styles.statCount, { color: theme.text }]}>
                    {member.businessCount ?? 0}
                  </Text>
                  <Text style={[styles.statLabel, { color: theme.textMuted }]}>
                    Businesses
                  </Text>
                </View>
              </View>

              {(member.badges?.innerCircle ||
                member.badges?.foundingMember ||
                member.isFollowingMe ||
                member.isMutedByMe ||
                member.membershipTier) && (
                <View style={styles.chipRow}>
                  {member.badges?.innerCircle && (
                    <View
                      style={[
                        styles.chip,
                        { backgroundColor: colors.light.primary[500] },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          { color: colors.light.neutral.white },
                        ]}
                      >
                        Inner Circle
                      </Text>
                    </View>
                  )}
                  {member.badges?.foundingMember && (
                    <View style={[styles.chip, { backgroundColor: '#C8A24A' }]}>
                      <Text
                        style={[
                          styles.chipText,
                          { color: colors.light.neutral.white },
                        ]}
                      >
                        Founding Member
                      </Text>
                    </View>
                  )}
                  {!!member.membershipTier && (
                    <View
                      style={[styles.chip, { backgroundColor: theme.bgAlt }]}
                    >
                      <Text style={[styles.chipText, { color: theme.textAlt }]}>
                        {member.membershipTier}
                      </Text>
                    </View>
                  )}
                  {member.isFollowingMe && (
                    <View
                      style={[styles.chip, { backgroundColor: theme.bgAlt }]}
                    >
                      <Text style={[styles.chipText, { color: theme.textAlt }]}>
                        Follows you
                      </Text>
                    </View>
                  )}
                  {member.isMutedByMe && (
                    <View
                      style={[styles.chip, { backgroundColor: theme.bgAlt }]}
                    >
                      <Text style={[styles.chipText, { color: theme.textAlt }]}>
                        Muted
                      </Text>
                    </View>
                  )}
                </View>
              )}

              {!!member.bio && (
                <Text style={[styles.bio, { color: theme.textAlt }]}>
                  {member.bio}
                </Text>
              )}

              {!!workText && (
                <Text style={[styles.workText, { color: theme.text }]}>
                  {workText}
                </Text>
              )}

              <View style={styles.metaRow}>
                {!!joinedText && (
                  <View style={styles.metaItem}>
                    <Icon
                      name="calendar"
                      size={12}
                      tintColor={theme.textSoft}
                    />
                    <Text style={[styles.metaText, { color: theme.textSoft }]}>
                      {joinedText}
                    </Text>
                  </View>
                )}
                {!!locationText && (
                  <View style={styles.metaItem}>
                    <Icon name="mappin" size={12} tintColor={theme.textSoft} />
                    <Text style={[styles.metaText, { color: theme.textSoft }]}>
                      {locationText}
                    </Text>
                  </View>
                )}
                {profileLinks.length > 0 && (
                  <Pressable
                    style={styles.metaItem}
                    accessibilityRole="link"
                    onPress={() => void Linking.openURL(profileLinks[0])}
                  >
                    <Icon name="link" size={12} tintColor={theme.textSoft} />
                    <Text style={[styles.metaText, { color: theme.textSoft }]}>
                      {profileLinks.length > 1
                        ? `${profileLinks.length} links`
                        : 'Link'}
                    </Text>
                  </Pressable>
                )}
              </View>

              {member.interests.length > 0 && (
                <View style={styles.chipRow}>
                  {member.interests.map((interest) => (
                    <View
                      key={interest}
                      style={[
                        styles.chip,
                        { borderColor: theme.border, borderWidth: 1 },
                      ]}
                    >
                      <Text style={[styles.chipText, { color: theme.textAlt }]}>
                        {interest}
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              <View style={styles.commonRow}>
                <View style={styles.mutualItem}>
                  {!!member.mutualFriendAvatars?.length && (
                    <View style={styles.mutualAvatars}>
                      {member.mutualFriendAvatars.slice(0, 3).map((uri, i) => (
                        <Avatar
                          key={uri + i}
                          uri={uri}
                          size="xs"
                          style={[
                            styles.mutualAvatar,
                            { borderColor: theme.bg },
                          ]}
                        />
                      ))}
                    </View>
                  )}
                  <Text style={[styles.commonText, { color: theme.textMuted }]}>
                    {member.mutualFollowCount ?? 0} Mutual{' '}
                    {member.mutualFollowCount === 1 ? 'friend' : 'friends'}
                  </Text>
                </View>
                {!!member.groupsInCommonCount && (
                  <Text style={[styles.commonText, { color: theme.textMuted }]}>
                    {member.groupsInCommonCount} groups in common
                  </Text>
                )}
                <Pressable
                  style={styles.spacesItem}
                  onPress={() =>
                    router.push(`/(community)/profile/${member.id}/spaces`)
                  }
                >
                  <Icon name="person.2" size={13} tintColor={theme.textSoft} />
                  <Text style={[styles.commonText, { color: theme.textMuted }]}>
                    {commonSpaceCount} spaces in common
                  </Text>
                  <Icon
                    name="chevron.right"
                    size={13}
                    tintColor={theme.textSoft}
                  />
                </Pressable>
              </View>

              {!isSelf && (
                <>
                  {isFollowing ? (
                    <View style={styles.actionRow}>
                      <Button
                        title="Following"
                        variant="outline"
                        onPress={toggleFollow}
                        disabled={followBusy}
                        style={styles.actionButton}
                      />
                      <Button
                        title="Message"
                        onPress={openDirectChat}
                        disabled={startDirectMessage.isPending}
                        style={styles.actionButton}
                      />
                    </View>
                  ) : (
                    <Button
                      title={member.isFollowingMe ? 'Follow back' : 'Follow'}
                      onPress={toggleFollow}
                      disabled={followBusy}
                      style={styles.followButton}
                    />
                  )}
                </>
              )}
            </View>
          </>
        }
      >
        {(page) =>
          member.limited ? (
            <View style={styles.body}>
              <Text style={[styles.limitedText, { color: theme.textMuted }]}>
                This profile is limited. Its posts aren&apos;t shown.
              </Text>
            </View>
          ) : (
            <>
              <View style={styles.body}>
                <View style={styles.tabContent}>
                  {page === 'posts' && postsLoading && (
                    <LoadingState variant="card" count={2} />
                  )}
                  {page === 'replies' && repliesLoading && (
                    <LoadingState variant="card" count={2} />
                  )}
                  {page === 'media' && mediaLoading && (
                    <LoadingState variant="card" count={2} />
                  )}
                  {page === 'posts' &&
                    posts.map((post) => (
                      <PostCard key={post.id} post={post} onLike={() => {}} />
                    ))}

                  {page === 'replies' &&
                    replies.map((post) => (
                      <PostCard key={post.id} post={post} onLike={() => {}} />
                    ))}

                  {page === 'reposts' &&
                    reposts.map((repost) => (
                      <View key={repost.id} style={styles.repostWrap}>
                        <View style={styles.repostLabel}>
                          <Icon
                            name="arrow.2.squarepath"
                            size={12}
                            tintColor={theme.textSoft}
                          />
                          <Text
                            style={[
                              styles.repostLabelText,
                              { color: theme.textSoft },
                            ]}
                          >
                            Reposted by {member.displayName}
                          </Text>
                        </View>
                        {repost.comment ? (
                          <Text
                            style={[
                              styles.repostComment,
                              { color: theme.text },
                            ]}
                          >
                            {repost.comment}
                          </Text>
                        ) : null}
                        <PostCard post={repost.post} />
                      </View>
                    ))}

                  {page === 'media' && (
                    <View style={styles.mediaGrid}>
                      {media.map((item) => (
                        <View key={item.id} style={styles.mediaTile}>
                          <Pressable
                            style={styles.mediaImage}
                            accessibilityRole="image"
                            accessibilityLabel="Open image"
                            onPress={() =>
                              !item.isVideo &&
                              openImageViewer(
                                media
                                  .filter((m) => !m.isVideo)
                                  .map((m) => m.url),
                                media
                                  .filter((m) => !m.isVideo)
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
                          {item.isVideo && (
                            <View style={styles.playButton}>
                              <Icon
                                name="play.fill"
                                size={14}
                                tintColor={colors.light.neutral.white}
                              />
                            </View>
                          )}
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              </View>
            </>
          )
        }
      </SwipeTabs>
    </SafeAreaView>
  )
}

const AVATAR_XL = 96

/** A round glass control for the banner: liquid glass on iOS, a frosted fallback elsewhere. */
function GlassButton({
  icon,
  label,
  onPress,
}: {
  icon: React.ComponentProps<typeof Icon>['name']
  label: string
  onPress: () => void
}) {
  return (
    <GlassView
      style={styles.glassButton}
      radius="full"
      glassEffectStyle="clear"
      isInteractive
    >
      <Pressable
        style={styles.glassButtonInner}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
      >
        <Icon name={icon} size={16} tintColor={colors.light.neutral.white} />
      </Pressable>
    </GlassView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  headerButtons: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  coverWrap: {
    height: 200,
  },
  cover: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.light.primary[100],
  },
  coverFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 60,
  },
  coverHeader: {
    position: 'absolute',
    top: 8,
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  coverHeaderRight: {
    flexDirection: 'row',
    gap: 10,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  glassButton: {
    width: 38,
    height: 38,
  },
  glassButtonInner: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarWrap: {
    // Pulled up so the avatar overlaps the bottom of the cover.
    marginTop: -AVATAR_XL / 2,
    width: AVATAR_XL,
    height: AVATAR_XL,
    borderRadius: AVATAR_XL / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 40,
  },
  // The header's body ends at the tabs, so it needs no bottom space of its own.
  headerBody: {
    paddingBottom: 24,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  name: {
    fontSize: 21,
    fontWeight: '500',
  },
  handle: {
    fontSize: 14,
    marginBottom: 14,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 12,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  statCount: {
    fontSize: 14,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 13,
  },
  bio: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    marginBottom: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
  },
  commonRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 10,
    marginBottom: 18,
  },
  mutualItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mutualAvatars: {
    flexDirection: 'row',
  },
  mutualAvatar: {
    marginLeft: -6,
    borderWidth: 1.5,
  },
  spacesItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  commonText: {
    fontSize: 12,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 0,
  },
  actionButton: {
    flex: 1,
    borderRadius: 999,
  },
  followButton: {
    borderRadius: 999,
    marginBottom: 0,
  },
  tabs: {
    marginBottom: 0,
  },
  tabContent: {
    gap: 12,
  },
  repostComment: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 6,
  },
  repostWrap: {
    gap: 6,
  },
  repostLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  repostLabelText: {
    fontSize: 12,
    fontWeight: '600',
  },
  mediaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  mediaTile: {
    width: '32%',
    aspectRatio: 1,
    borderRadius: 8,
    overflow: 'hidden',
  },
  mediaImage: {
    width: '100%',
    height: '100%',
  },
  playButton: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginTop: -14,
    marginLeft: -14,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  workText: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 10,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  limitedText: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 24,
  },
  empty: {
    textAlign: 'center',
    marginTop: 40,
    paddingHorizontal: 20,
  },
})
