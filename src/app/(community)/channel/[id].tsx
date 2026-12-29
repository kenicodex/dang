import { LiveSessionsStrip } from '@/components/community/LiveSessionsStrip'
import { comingSoon } from '@/components/ui/comingSoon'
import { Icon } from '@/components/ui/Icon'
import { openImageViewer } from '@/components/ui/ImageViewer'
import { useTheme } from '@/hooks/use-theme'
import { useQueryClient } from '@tanstack/react-query'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useMemo, useState, type ComponentProps } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { ApiError } from '@/api/client'
import {
  postsKeys,
  usePendingSpacePosts,
  useSpacePosts,
} from '@/api/hooks/posts.hooks'
import {
  useApplyToSpaceMutation,
  useJoinSpaceMutation,
  useLeaveSpaceMutation,
  useSpace,
  useSpaceMembers,
} from '@/api/hooks/spaces.hooks'
import {
  spaceMemberKey,
  spaceMemberUserId,
  spaceMemberView,
  type SpaceMember,
} from '@/api/services/spaces.service'
import {
  InviteMembersSheet,
  InviteModeratorSheet,
} from '@/components/community/InviteSheets'
import { JoinSpaceModal } from '@/components/community/JoinSpaceModal'
import { LeaveSpaceSheet } from '@/components/community/LeaveSpaceSheet'
import { ModeratorMoreSheet } from '@/components/community/ModeratorMoreSheet'
import { ModeratorOverview } from '@/components/community/ModeratorOverview'
import { toLegacyPost } from '@/components/community/postAdapters'
import { PostCard } from '@/components/community/PostCard'
import { isSpaceModerator } from '@/components/community/spaceRoles'
import { CATEGORY_STYLE } from '@/components/community/spaces.data'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { LoadingState } from '@/components/ui/ContentState'
import { GlassView } from '@/components/ui/GlassView'
import { NotFoundState } from '@/components/ui/NotFoundState'
import { Sheet } from '@/components/ui/Sheet'
import { SwipeTabs } from '@/components/ui/SwipeTabs'
import { Text } from '@/components/ui/Text'
import { usePullToRefresh } from '@/hooks/usePullToRefresh'
import { initialsOf } from '@/lib/initials'
import { logSpace } from '@/lib/spaceLog'
import { followSpace } from '@/realtime/socket'
import { useAuthStore, useRealtimeStore, useUIStore } from '@/store'
import { colors } from '@/theme/colors'

type DetailTab = 'overview' | 'trending' | 'media' | 'members' | 'about'

function formatMemberCount(count: number) {
  count = Number.isFinite(count) ? count : 0
  if (count >= 1000) return `${(count / 1000).toFixed(1)}k`
  return String(count)
}

function initialsFor(name: string) {
  return initialsOf(name)
}

function MemberRow({ member }: { member: SpaceMember }) {
  const theme = useTheme()
  const view = spaceMemberView(member)
  const displayName = view.displayName
  const handle = view.handle ? `@${view.handle}` : ''
  return (
    <View style={styles.memberListRow}>
      <Avatar initials={initialsFor(displayName)} size="md" />
      <View style={styles.memberInfo}>
        <View style={styles.memberTopRow}>
          <View style={styles.memberNames}>
            <Text style={[styles.memberName, { color: theme.text }]}>
              {displayName}
            </Text>
            {!!handle && (
              <Text style={[styles.memberHandle, { color: theme.textMuted }]}>
                {handle}
              </Text>
            )}
          </View>
          <Button
            title="Follow"
            size="sm"
            style={styles.followButton}
            onPress={() => comingSoon('Following members')}
          />
        </View>
        <Text
          style={[styles.memberBio, { color: theme.textMuted }]}
          numberOfLines={1}
        >
          {member.role === 'LEADER'
            ? 'Leader'
            : member.role === 'MODERATOR'
              ? 'Moderator'
              : 'Member'}
        </Text>
      </View>
    </View>
  )
}

export default function SpaceDetailScreen() {
  const theme = useTheme()
  const { refreshControl } = usePullToRefresh()
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const showToast = useUIStore((s) => s.showToast)
  const currentUserId = useAuthStore((s) => s.user?.id)

  const {
    data: space,
    isLoading: isSpaceLoading,
    isError: isSpaceError,
    error: spaceError,
    refetch: refetchSpace,
  } = useSpace(id ?? '')

  const isSpacePlanError =
    spaceError instanceof ApiError &&
    (spaceError.code === 'PLAN_ACCESS' || spaceError.status === 403)
  const isSpaceNotFound =
    spaceError instanceof ApiError && spaceError.status === 404
  const {
    data: members = [],
    isPending: membersLoading,
    isError: membersError,
    refetch: refetchMembers,
  } = useSpaceMembers(id ?? '')
  const { mutateAsync: joinSpace, isPending: isJoining } =
    useJoinSpaceMutation()
  const { mutateAsync: applyToSpace, isPending: isApplying } =
    useApplyToSpaceMutation()
  const { mutateAsync: leaveSpace } = useLeaveSpaceMutation()

  // The space detail says whether I'm a member; the member list is the fallback.
  const isJoined =
    !!space?.isMember ||
    !!space?.membership ||
    (!!currentUserId &&
      members.some((member) => spaceMemberUserId(member) === currentUserId))
  const joinedOn = space?.membership?.joinedAt
    ? new Date(space.membership.joinedAt).toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : undefined
  const moderator = members.find(
    (member) => member.role === 'LEADER' || member.role === 'MODERATOR',
  )
  const allMembers = useMemo(() => members, [members])

  const isModerator = isSpaceModerator(space, members, currentUserId)
  const [tabChoice, setTab] = useState<DetailTab | null>(null)
  const tab: DetailTab = tabChoice ?? (isModerator ? 'overview' : 'trending')
  const [rulesVisible, setRulesVisible] = useState(false)
  const [leaveVisible, setLeaveVisible] = useState(false)
  const [moreVisible, setMoreVisible] = useState(false)
  const [inviteMembersVisible, setInviteMembersVisible] = useState(false)
  const [inviteModeratorVisible, setInviteModeratorVisible] = useState(false)

  // Moderators see the pending-review count; members never load the queue.
  const { data: pendingPages } = usePendingSpacePosts(
    isModerator ? (space?.id ?? '') : '',
  )
  const pendingCount =
    pendingPages?.pages.reduce((total, page) => total + page.items.length, 0) ??
    0

  const { data: trendingPage } = useSpacePosts(space?.id ?? '', {
    sort: 'TRENDING',
  })
  const { data: mediaPage } = useSpacePosts(space?.id ?? '', {
    tab: 'media',
  })

  const posts = useMemo(
    () => (trendingPage?.items ?? []).map((post) => toLegacyPost(post)),
    [trendingPage],
  )
  const mediaPosts = useMemo(
    () => (mediaPage?.items ?? []).map((post) => toLegacyPost(post)),
    [mediaPage],
  )
  const guidelines = useMemo(
    () =>
      (space?.guidelines ?? '')
        .split('.')
        .map((rule) => rule.trim())
        .filter(Boolean),
    [space?.guidelines],
  )

  // Follow this space's realtime updates while the screen is open.
  useEffect(() => {
    if (!id) return
    logSpace('opened space', { spaceId: id })
    const stopFollowing = followSpace(id)
    return () => {
      logSpace('closed space', { spaceId: id })
      stopFollowing()
    }
  }, [id])
  // Logs the space details each time they load or refresh.
  useEffect(() => {
    if (!space) return
    logSpace('space details', {
      id: space.id,
      name: space.name,
      category: space.category,
      memberCount: space.memberCount,
      isMember: space.isMember,
      membership: space.membership,
      updatedAt: space.updatedAt,
    })
  }, [space])
  const queryClient = useQueryClient()
  const newPostCount = useRealtimeStore((s) => s.newPosts[id ?? ''] ?? 0)
  const showNewPosts = () => {
    if (!id) return
    useRealtimeStore.getState().clearNewPosts(id)
    queryClient.invalidateQueries({ queryKey: [...postsKeys.all, 'space', id] })
  }

  if (isSpaceLoading) {
    return (
      <SafeAreaView
        style={[
          styles.safeArea,
          { backgroundColor: theme.bg },
          { backgroundColor: theme.bg },
        ]}
        edges={['top', 'bottom']}
      >
        <LoadingState variant="detail" />
      </SafeAreaView>
    )
  }

  if (isSpaceError) {
    return (
      <SafeAreaView
        style={[
          styles.safeArea,
          { backgroundColor: theme.bg },
          { backgroundColor: theme.bg },
        ]}
        edges={['top', 'bottom']}
      >
        {isSpacePlanError ? (
          <NotFoundState
            icon="exclamationmark.circle"
            title="Upgrade to join this community"
            description={
              (spaceError instanceof ApiError ? spaceError.message : '') ||
              "Your plan doesn't include the community. Upgrade to open spaces and post."
            }
            primaryAction={{
              label: 'View plans',
              onPress: () => router.push('/(account)/change-plan'),
            }}
            secondaryAction={{ label: 'Go back', onPress: () => router.back() }}
          />
        ) : isSpaceNotFound ? (
          <NotFoundState
            icon="exclamationmark.circle"
            title="Space not found"
            description="This space may have been removed or the link is incorrect."
            secondaryAction={{ label: 'Go back', onPress: () => router.back() }}
          />
        ) : (
          <NotFoundState
            icon="exclamationmark.circle"
            title="Couldn't load this space"
            description="Check your connection and try again."
            primaryAction={{
              label: 'Try again',
              onPress: () => refetchSpace(),
            }}
            secondaryAction={{ label: 'Go back', onPress: () => router.back() }}
          />
        )}
      </SafeAreaView>
    )
  }

  if (!space) {
    return (
      <SafeAreaView
        style={[
          styles.safeArea,
          { backgroundColor: theme.bg },
          { backgroundColor: theme.bg },
        ]}
        edges={['top', 'bottom']}
      >
        <NotFoundState
          title="Space not found"
          description="This space may have been removed, or it may be private."
          primaryAction={{
            label: 'Browse spaces',
            onPress: () => router.replace('/(community)/channels'),
          }}
          secondaryAction={{ label: 'Go back', onPress: () => router.back() }}
        />
      </SafeAreaView>
    )
  }

  const style = CATEGORY_STYLE[space.category ?? ''] ?? {
    gradient: [colors.light.primary[300], colors.light.primary[700]] as [
      string,
      string,
    ],
    emoji: space.emoji ?? '',
  }

  const onComposePress = () => {
    if (!isJoined && !isModerator) {
      setRulesVisible(true)
      return
    }
    router.push({ pathname: '/create-post', params: { slug: space.id } })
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
      {newPostCount > 0 && (
        <Pressable
          onPress={showNewPosts}
          style={[styles.newPosts, { backgroundColor: theme.brandSoft }]}
        >
          <Text style={[styles.newPostsText, { color: theme.brandText }]}>
            New posts
          </Text>
        </Pressable>
      )}
      <SwipeTabs
        tabs={
          isModerator
            ? [
                { value: 'overview', label: 'Overview' },
                { value: 'trending', label: 'Trending' },
                { value: 'members', label: 'Members' },
                { value: 'about', label: 'About' },
              ]
            : [
                { value: 'trending', label: 'Trending' },
                { value: 'media', label: 'Media' },
                { value: 'about', label: 'About' },
              ]
        }
        value={tab}
        onChange={setTab}
        style={styles.tabRow}
        scrollProps={{ refreshControl: refreshControl }}
        header={
          <>
            <LinearGradient colors={style.gradient} style={styles.banner}>
              {space.coverImageUrl ? (
                <Pressable
                  style={StyleSheet.absoluteFill}
                  accessibilityRole="image"
                  accessibilityLabel="Open cover photo"
                  onPress={() => openImageViewer([space.coverImageUrl!])}
                >
                  <Image
                    source={{ uri: space.coverImageUrl }}
                    style={StyleSheet.absoluteFill}
                    contentFit="cover"
                  />
                </Pressable>
              ) : null}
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
                <View style={styles.bannerActions}>
                  <GlassView
                    style={styles.circleButtonGlass}
                    radius="full"
                    glassEffectStyle="clear"
                    isInteractive
                  >
                    <Pressable
                      style={styles.circleButtonInner}
                      onPress={() => router.push('/(community)/search')}
                    >
                      <Icon
                        name="magnifyingglass"
                        size={16}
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
                      onPress={() => setMoreVisible(true)}
                      accessibilityRole="button"
                      accessibilityLabel="More actions"
                    >
                      <Icon
                        name="ellipsis"
                        size={16}
                        tintColor={colors.light.neutral.white}
                      />
                    </Pressable>
                  </GlassView>
                </View>
              </SafeAreaView>
              <Text style={styles.bannerEmoji}>{style.emoji}</Text>
            </LinearGradient>
            <LiveSessionsStrip spaceId={id} />

            <View style={styles.body}>
              <Text variant="h1" style={styles.name}>
                {space.name}
              </Text>

              <View style={styles.categoryRow}>
                <View
                  style={[styles.dot, { backgroundColor: style.gradient[1] }]}
                />
                <Text style={[styles.categoryText, { color: theme.textMuted }]}>
                  {space.category}
                </Text>
              </View>

              <View style={styles.memberRow}>
                <View style={styles.avatarRow}>
                  {(space.memberAvatars ?? [])
                    .slice(0, 3)
                    .map((initials, i) => (
                      <View
                        key={initials + i}
                        style={[
                          [styles.avatarWrap, { borderColor: theme.bg }],
                          i > 0 && styles.avatarOverlap,
                        ]}
                      >
                        <Avatar initials={initials} size="xs" />
                      </View>
                    ))}
                </View>
                <Text style={[styles.memberCount, { color: theme.text }]}>
                  {formatMemberCount(space.memberCount)} Members
                </Text>
                <View style={styles.spacer} />
                <Pressable
                  style={[styles.iconCircle, { borderColor: theme.border }]}
                  onPress={() => comingSoon('Space notifications')}
                  accessibilityRole="button"
                  accessibilityLabel="Notifications"
                >
                  <Icon name="bell" size={16} tintColor={theme.text} />
                </Pressable>
                <Pressable
                  style={[styles.iconCircle, { borderColor: theme.border }]}
                  onPress={() => comingSoon('Sharing spaces')}
                  accessibilityRole="button"
                  accessibilityLabel="Share space"
                >
                  <Icon
                    name="square.and.arrow.up"
                    size={16}
                    tintColor={theme.text}
                  />
                </Pressable>
              </View>

              <Text style={[styles.tagline, { color: theme.textMuted }]}>
                {space.tagline}
              </Text>

              {!isJoined && !isModerator && (
                <View style={styles.actionsRow}>
                  <Button
                    title={space.isPrivate ? 'Request to Join' : 'Join Space'}
                    loading={isJoining || isApplying}
                    style={[styles.actionButton, styles.joinButton]}
                    onPress={() => setRulesVisible(true)}
                  />
                </View>
              )}

              {isJoined && joinedOn && (
                <Text style={[styles.tagline, { color: theme.textMuted }]}>
                  Joined {joinedOn}
                </Text>
              )}
            </View>
          </>
        }
      >
        {(page) => (
          <>
            <View style={styles.body}>
              <View style={styles.tabContent}>
                {page === 'overview' && isModerator && (
                  <ModeratorOverview
                    pendingCount={pendingCount}
                    onQueuePress={() =>
                      router.push(`/(circles)/${space.id}/pending`)
                    }
                    onCreatePost={onComposePress}
                    onInviteMembers={() => setInviteMembersVisible(true)}
                    onManageMods={() =>
                      router.push(`/(circles)/${space.id}/moderators`)
                    }
                  />
                )}

                {page === 'members' && (
                  <View style={styles.membersList}>
                    {membersLoading ? (
                      <LoadingState variant="list" count={3} />
                    ) : allMembers.length ? (
                      allMembers.map((member, index) => (
                        <MemberRow
                          key={spaceMemberKey(member) || `member-${index}`}
                          member={member}
                        />
                      ))
                    ) : (
                      <Text style={[styles.empty, { color: theme.textMuted }]}>
                        No members yet.
                      </Text>
                    )}
                  </View>
                )}

                {(page === 'trending' || page === 'media') &&
                  ((page === 'trending' ? posts : mediaPosts).length > 0 ? (
                    (page === 'trending' ? posts : mediaPosts).map((post) => (
                      <PostCard
                        key={post.id}
                        post={post}
                        onPress={() =>
                          router.push(`/(community)/thread/${post.id}`)
                        }
                        onReply={() =>
                          router.push(`/(community)/thread/${post.id}`)
                        }
                      />
                    ))
                  ) : (
                    <Text style={[styles.empty, { color: theme.textMuted }]}>
                      No posts yet. Be the first to share something.
                    </Text>
                  ))}

                {page === 'about' && (
                  <View style={styles.aboutSection}>
                    <Text style={[styles.aboutHeading, { color: theme.text }]}>
                      About this space
                    </Text>
                    <Text style={[styles.aboutText, { color: theme.textAlt }]}>
                      {space.description}
                    </Text>

                    <View style={styles.aboutDivider} />

                    <Text style={[styles.aboutHeading, { color: theme.text }]}>
                      Space Guidelines
                    </Text>
                    {guidelines.map((rule, i) => (
                      <View key={rule} style={styles.guidelineRow}>
                        <View style={styles.guidelineBubble}>
                          <Text style={styles.guidelineNumber}>{i + 1}</Text>
                        </View>
                        <Text
                          style={[styles.aboutRule, { color: theme.textAlt }]}
                        >
                          {rule}
                        </Text>
                      </View>
                    ))}

                    <View style={styles.aboutDivider} />
                    <Text style={[styles.aboutHeading, { color: theme.text }]}>
                      Moderated by
                    </Text>
                    {membersLoading ? (
                      <LoadingState variant="list" count={1} />
                    ) : membersError ? (
                      <View style={styles.membersStatus}>
                        <Text
                          style={[styles.aboutRule, { color: theme.textAlt }]}
                        >
                          Couldn&apos;t load moderators.
                        </Text>
                        <Button
                          title="Try again"
                          variant="outline"
                          size="sm"
                          onPress={() => refetchMembers()}
                        />
                      </View>
                    ) : moderator ? (
                      <MemberRow member={moderator} />
                    ) : (
                      <Text
                        style={[styles.aboutRule, { color: theme.textAlt }]}
                      >
                        No moderators yet.
                      </Text>
                    )}

                    <View style={styles.aboutDivider} />
                    <Text style={[styles.aboutHeading, { color: theme.text }]}>
                      Members
                    </Text>
                    {membersLoading ? (
                      <LoadingState variant="list" count={3} />
                    ) : membersError ? (
                      <View style={styles.membersStatus}>
                        <Text
                          style={[styles.aboutRule, { color: theme.textAlt }]}
                        >
                          Couldn&apos;t load members. Check your connection and
                          try again.
                        </Text>
                        <Button
                          title="Try again"
                          variant="outline"
                          size="sm"
                          onPress={() => refetchMembers()}
                        />
                      </View>
                    ) : allMembers.length ? (
                      <>
                        {allMembers.map((member, index) => (
                          <MemberRow
                            key={spaceMemberKey(member) || `member-${index}`}
                            member={member}
                          />
                        ))}
                        <Pressable
                          onPress={() =>
                            router.push(`/(circles)/${space.id}/members`)
                          }
                        >
                          <Text style={styles.seeMore}>Manage members</Text>
                        </Pressable>
                      </>
                    ) : (
                      <Text
                        style={[styles.aboutRule, { color: theme.textAlt }]}
                      >
                        No members yet. Invite someone to get started.
                      </Text>
                    )}

                    {isModerator && (
                      <Pressable
                        onPress={() =>
                          router.push(`/(circles)/${space.id}/invite`)
                        }
                      >
                        <Text style={styles.seeMore}>
                          Invite someone to this space
                        </Text>
                      </Pressable>
                    )}
                  </View>
                )}
              </View>
            </View>
          </>
        )}
      </SwipeTabs>

      <Pressable style={styles.fab} onPress={onComposePress}>
        <Icon
          name="plus"
          size={22}
          tintColor={colors.light.neutral.white}
          weight="bold"
        />
      </Pressable>

      <JoinSpaceModal
        visible={rulesVisible}
        space={space}
        onClose={() => setRulesVisible(false)}
        loading={isJoining || isApplying}
        onAgree={async () => {
          try {
            if (space.isPrivate) {
              await applyToSpace({ id: space.id, acceptGuidelines: true })
              showToast('Your application has been sent for review.', 'success')
            } else {
              await joinSpace({ id: space.id, acceptGuidelines: true })
            }
          } catch (err) {
            const message =
              err instanceof ApiError
                ? err.message
                : 'Could not join this space. Please try again.'
            showToast(message, 'error')
          } finally {
            setRulesVisible(false)
          }
        }}
      />

      {isModerator ? (
        <ModeratorMoreSheet
          visible={moreVisible}
          onClose={() => setMoreVisible(false)}
          onCreatePost={() => {
            setMoreVisible(false)
            onComposePress()
          }}
          onCreateLiveRoom={() => {
            setMoreVisible(false)
            router.push(`/(circles)/${space.id}/live/new`)
          }}
          onInviteModerators={() => {
            setMoreVisible(false)
            setInviteModeratorVisible(true)
          }}
          onInviteMembers={() => {
            setMoreVisible(false)
            setInviteMembersVisible(true)
          }}
        />
      ) : null}

      {!isModerator && (
        <Sheet
          visible={moreVisible}
          onClose={() => setMoreVisible(false)}
          title="More actions"
        >
          <MoreRow
            icon="square.and.arrow.up"
            label="Share"
            onPress={() => {
              setMoreVisible(false)
              comingSoon('Sharing spaces')
            }}
          />
          <MoreRow
            icon="link"
            label="Copy Link"
            onPress={() => {
              setMoreVisible(false)
              comingSoon('Copy link')
            }}
          />
          {isJoined && (
            <MoreRow
              icon="rectangle.portrait.and.arrow.right"
              label="Exit this space"
              danger
              onPress={() => {
                setMoreVisible(false)
                setLeaveVisible(true)
              }}
            />
          )}
        </Sheet>
      )}

      <InviteMembersSheet
        visible={inviteMembersVisible}
        spaceId={space.id}
        members={members}
        isAdmin={isModerator}
        onClose={() => setInviteMembersVisible(false)}
      />
      {isModerator && (
        <InviteModeratorSheet
          visible={inviteModeratorVisible}
          spaceId={space.id}
          members={members}
          onClose={() => setInviteModeratorVisible(false)}
        />
      )}

      <LeaveSpaceSheet
        visible={leaveVisible}
        spaceName={space.name}
        onClose={() => setLeaveVisible(false)}
        onConfirmLeave={async () => {
          try {
            await leaveSpace(space.id)
          } catch (err) {
            const message =
              err instanceof ApiError
                ? err.message
                : 'Could not leave this space. Please try again.'
            showToast(message, 'error')
          }
        }}
      />
    </SafeAreaView>
  )
}

function MoreRow({
  icon,
  label,
  danger,
  onPress,
}: {
  icon: ComponentProps<typeof Icon>['name']
  label: string
  danger?: boolean
  onPress: () => void
}) {
  const theme = useTheme()
  const tint = danger ? theme.danger : theme.text
  return (
    <Pressable style={styles.moreRow} onPress={onPress}>
      <Icon name={icon} size={22} tintColor={tint} />
      <Text style={[styles.moreRowText, { color: tint }]}>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  newPosts: {
    alignSelf: 'center',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginBottom: 8,
  },
  newPostsText: {
    fontSize: 13,
    fontWeight: '600',
  },
  spacer: {
    flex: 1,
  },
  membersList: {
    paddingTop: 16,
    gap: 4,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    paddingVertical: 18,
  },
  moreRowText: {
    fontSize: 20,
    fontWeight: '400',
  },
  safeArea: {
    flex: 1,
  },
  banner: {
    height: 220,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  bannerBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  bannerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
  bannerEmoji: {
    fontSize: 56,
    marginBottom: 20,
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  name: {
    fontSize: 26,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '600',
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  avatarRow: {
    flexDirection: 'row',
  },
  avatarWrap: {
    borderRadius: 999,
    borderWidth: 2,
  },
  avatarOverlap: {
    marginLeft: -8,
  },
  memberCount: {
    fontSize: 14,
    fontWeight: '600',
  },
  tagline: {
    fontSize: 15,
    marginTop: 12,
    lineHeight: 21,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  actionButton: {
    flex: 1,
    borderRadius: 999,
  },
  joinButton: {
    backgroundColor: colors.light.primary[500],
  },
  tabRow: {
    marginTop: 24,
  },
  tabContent: {
    paddingTop: 16,
    paddingBottom: 100,
  },
  empty: {
    textAlign: 'center',
    marginTop: 40,
  },
  membersStatus: {
    gap: 10,
    alignItems: 'flex-start',
  },
  aboutSection: {
    gap: 12,
  },
  aboutText: {
    fontSize: 15,
    lineHeight: 22,
  },
  aboutHeading: {
    fontSize: 20,
    fontWeight: '500',
    marginTop: 8,
  },
  aboutDivider: {
    height: 1,
    backgroundColor: colors.light.border,
    marginVertical: 4,
  },
  guidelineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  guidelineBubble: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.light.primary[100],
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  guidelineNumber: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.light.primary[600],
  },
  aboutRule: {
    flex: 1,
    fontSize: 15,
    lineHeight: 21,
  },
  memberListRow: {
    flexDirection: 'row',
    gap: 12,
  },
  memberInfo: {
    flex: 1,
  },
  memberTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  memberNames: {
    flex: 1,
  },
  memberName: {
    fontSize: 15,
    fontWeight: '500',
  },
  memberHandle: {
    fontSize: 13,
    marginTop: 2,
  },
  followButton: {
    borderRadius: 999,
  },
  memberBio: {
    fontSize: 13,
    marginTop: 4,
  },
  seeMore: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.light.primary[500],
    textAlign: 'center',
    marginTop: 4,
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
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
})
