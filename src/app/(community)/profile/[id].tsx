import { comingSoon } from '@/components/ui/comingSoon'
import { useTheme } from '@/hooks/use-theme'
import { useMemo, useState } from 'react'
import { router, useLocalSearchParams } from 'expo-router'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { Icon } from '@/components/ui/Icon'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { SwipeTabs } from '@/components/ui/SwipeTabs'
import { ProfileSkeleton } from '@/components/ui/LoadingScreens'
import { PageError } from '@/components/ui/PageStates'
import { LoadingState } from '@/components/ui/ContentState'
import { Text } from '@/components/ui/Text'
import { PostCard } from '@/components/community/PostCard'
import { toLegacyPost } from '@/components/community/postAdapters'
import { useSpaces } from '@/api/hooks/spaces.hooks'
import { useUserPosts, useUserReposts } from '@/api/hooks/posts.hooks'
import { useMemberProfile } from '@/api/hooks/users.hooks'
import { useCommunityStore } from '@/store/useCommunityStore'
import { useMembersStore } from '@/store/useMembersStore'
import { colors } from '@/theme/colors'
import { initialsOf } from '@/lib/initials'
import { usePullToRefresh } from '@/hooks/usePullToRefresh'

type ProfileTab = 'posts' | 'replies' | 'media' | 'reposts'

function formatJoined(date: Date) {
  return `Joined ${date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`
}

export default function ProfileScreen() {
  const theme = useTheme()
  const { refreshControl } = usePullToRefresh()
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

  const followingIds = useMembersStore((s) => s.followingIds)
  const toggleFollow = useMembersStore((s) => s.toggleFollow)
  const joinedSpaceIds = useCommunityStore((s) => s.joinedSpaceIds)

  const isFollowing = member ? followingIds.includes(member.id) : false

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
        post.mediaUrl
          ? [
              {
                id: post.id,
                url: post.mediaUrl,
                isVideo: post.contentType === 'VIDEO',
              },
            ]
          : [],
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
      edges={['top']}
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
              <Image
                source={{ uri: member.coverImageUrl }}
                style={styles.cover}
                contentFit="cover"
              />
              <LinearGradient
                colors={['rgba(255,255,255,0)', theme.bg]}
                style={styles.coverFade}
              />
              <View style={styles.coverHeader}>
                <Pressable
                  style={styles.iconButton}
                  onPress={() => router.back()}
                  hitSlop={8}
                >
                  <Icon name="chevron.left" size={18} tintColor={theme.text} />
                </Pressable>
                <View style={styles.coverHeaderRight}>
                  <Pressable
                    style={styles.iconButton}
                    onPress={() => router.push('/(community)/sisters-search')}
                  >
                    <Icon
                      name="magnifyingglass"
                      size={16}
                      tintColor={theme.text}
                    />
                  </Pressable>
                  <Pressable
                    style={styles.iconButton}
                    accessibilityRole="button"
                    accessibilityLabel="More options"
                    onPress={() => comingSoon('More options')}
                  >
                    <Icon name="ellipsis" size={16} tintColor={theme.text} />
                  </Pressable>
                </View>
              </View>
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
            </View>

            <View style={styles.body}>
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
              </View>

              {!!member.bio && (
                <Text style={[styles.bio, { color: theme.textAlt }]}>
                  {member.bio}
                </Text>
              )}

              <View style={styles.metaRow}>
                {!!member.location && (
                  <View style={styles.metaItem}>
                    <Icon name="mappin" size={12} tintColor={theme.textSoft} />
                    <Text style={[styles.metaText, { color: theme.textSoft }]}>
                      {member.location}
                    </Text>
                  </View>
                )}
                <View style={styles.metaItem}>
                  <Icon name="calendar" size={12} tintColor={theme.textSoft} />
                  <Text style={[styles.metaText, { color: theme.textSoft }]}>
                    {formatJoined(member.joinedAt)}
                  </Text>
                </View>
              </View>

              <View style={styles.commonRow}>
                {!!member.mutualFriendCount && (
                  <View style={styles.mutualItem}>
                    <View style={styles.mutualAvatars}>
                      {member.mutualFriendAvatars?.slice(0, 3).map((uri, i) => (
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
                    <Text
                      style={[styles.commonText, { color: theme.textMuted }]}
                    >
                      {member.mutualFriendCount} Mutual friends
                    </Text>
                  </View>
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

              {isFollowing ? (
                <View style={styles.actionRow}>
                  <Button
                    title="Following"
                    variant="outline"
                    onPress={() => toggleFollow(member.id)}
                    style={styles.actionButton}
                  />
                  <Button
                    title="Message"
                    onPress={() => router.push('/(chat)/new')}
                    style={styles.actionButton}
                  />
                </View>
              ) : (
                <Button
                  title="Follow"
                  onPress={() => toggleFollow(member.id)}
                  style={styles.followButton}
                />
              )}
            </View>
          </>
        }
      >
        {(page) => (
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
                          style={[styles.repostComment, { color: theme.text }]}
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
                        <Image
                          source={{ uri: item.url }}
                          style={styles.mediaImage}
                          contentFit="cover"
                        />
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
        )}
      </SwipeTabs>
    </SafeAreaView>
  )
}

const AVATAR_XL = 96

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
  avatarWrap: {
    position: 'absolute',
    left: 20,
    bottom: -AVATAR_XL / 2,
    width: AVATAR_XL,
    height: AVATAR_XL,
    borderRadius: AVATAR_XL / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: AVATAR_XL / 2 + 12,
    paddingBottom: 40,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  name: {
    fontSize: 21,
    fontWeight: '800',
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
    justifyContent: 'space-between',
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
    marginBottom: 20,
  },
  actionButton: {
    flex: 1,
    borderRadius: 999,
  },
  followButton: {
    borderRadius: 999,
    marginBottom: 20,
  },
  tabs: {
    marginBottom: 16,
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
  empty: {
    textAlign: 'center',
    marginTop: 40,
    paddingHorizontal: 20,
  },
})
