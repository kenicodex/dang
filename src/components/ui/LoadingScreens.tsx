import React from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTheme } from '@/hooks/use-theme'
import { Skeleton } from './Skeleton'

/** Accessibility props shared by every full loading layout. */
const busy = {
  accessibilityRole: 'progressbar' as const,
  accessibilityLabel: 'Loading',
  accessibilityState: { busy: true },
}

function ChipRow({ count = 4 }: { count?: number }) {
  const theme = useTheme()
  return (
    <View style={styles.chipRow}>
      {Array.from({ length: count }, (_, i) => (
        <Skeleton
          key={i}
          width={i === 0 ? 56 : 92}
          height={34}
          borderRadius={17}
        />
      ))}
    </View>
  )
}

function AvatarStack({
  size = 28,
  count = 3,
}: {
  size?: number
  count?: number
}) {
  const theme = useTheme()
  return (
    <View style={styles.avatarStack}>
      {Array.from({ length: count }, (_, i) => (
        <Skeleton
          key={i}
          width={size}
          height={size}
          borderRadius={size / 2}
          style={[
            styles.avatarOverlap,
            { borderColor: theme.surface },
            i > 0 && { marginLeft: -size * 0.3 },
          ]}
        />
      ))}
    </View>
  )
}

/** Spaces tab, Discover: filter chips above a list of space cards (thumbnail left, text and member avatars right). */
export function SpacesListSkeleton({ count = 4 }: { count?: number }) {
  const theme = useTheme()
  return (
    <View style={[styles.pageGrey, { backgroundColor: theme.bgAlt }]} {...busy}>
      <ChipRow />
      <View style={styles.listGap}>
        {Array.from({ length: count }, (_, i) => (
          <View
            key={i}
            style={[styles.spaceCard, { backgroundColor: theme.surface }]}
          >
            <View
              style={[
                styles.spaceThumb,
                { backgroundColor: theme.skeletonStrong },
              ]}
            />
            <View style={styles.spaceBody}>
              <Skeleton width="75%" height={12} />
              <Skeleton width="55%" height={10} />
              <Skeleton width="35%" height={8} />
              <AvatarStack />
            </View>
          </View>
        ))}
      </View>
    </View>
  )
}

/** Member profile: cover, name and handle, member avatars, Trending / Media / About tabs, then post rows. */
export function ProfileSkeleton() {
  const theme = useTheme()
  return (
    <SafeAreaView
      style={[styles.pageGrey, { backgroundColor: theme.bgAlt }]}
      edges={['top', 'bottom']}
      {...busy}
    >
      <View style={[styles.cover, { backgroundColor: theme.skeletonStrong }]}>
        <View style={styles.coverActions}>
          <Skeleton width={40} height={40} borderRadius={20} />
          <Skeleton width={40} height={40} borderRadius={20} />
        </View>
      </View>
      <View style={[styles.profileHeader, { backgroundColor: theme.surface }]}>
        <Skeleton width="60%" height={18} />
        <Skeleton width="30%" height={12} style={styles.gapTop} />
        <View style={styles.profileMeta}>
          <AvatarStack size={32} />
          <Skeleton width="40%" height={12} />
        </View>
      </View>
      <View style={[styles.tabs, { backgroundColor: theme.surface }]}>
        <View style={styles.tab}>
          <Skeleton width={64} height={12} />
          <View
            style={[styles.tabUnderline, { backgroundColor: theme.brand }]}
          />
        </View>
        <View style={styles.tab}>
          <Skeleton width={48} height={12} />
        </View>
        <View style={styles.tab}>
          <Skeleton width={48} height={12} />
        </View>
      </View>
      <ScrollView scrollEnabled={false} contentContainerStyle={styles.listGap}>
        <PostRowSkeleton />
        <PostRowSkeleton withMedia />
      </ScrollView>
    </SafeAreaView>
  )
}

/** One post in a feed: author row, text lines, optional media block. */
export function PostRowSkeleton({
  withMedia = false,
}: {
  withMedia?: boolean
}) {
  const theme = useTheme()
  return (
    <View style={[styles.postRow, { backgroundColor: theme.surface }]}>
      <View style={styles.postHeader}>
        <Skeleton width={36} height={36} borderRadius={18} />
        <View style={styles.postMeta}>
          <Skeleton width="45%" height={12} />
          <Skeleton width="25%" height={10} />
        </View>
      </View>
      <Skeleton width="100%" height={12} style={styles.gapTop} />
      <Skeleton width="80%" height={12} style={styles.gapSmall} />
      {withMedia ? (
        <Skeleton
          width="100%"
          height={160}
          borderRadius={14}
          style={styles.gapTop}
        />
      ) : null}
    </View>
  )
}

function PersonCardSkeleton({ width }: { width: number | `${number}%` }) {
  const theme = useTheme()
  return (
    <View
      style={[
        [styles.personCard, { backgroundColor: theme.surface }],
        { width },
      ]}
    >
      <View
        style={[styles.personBanner, { backgroundColor: theme.skeletonStrong }]}
      />
      <View style={styles.personAvatarWrap}>
        <Skeleton width={56} height={56} borderRadius={28} />
      </View>
      <Skeleton width="60%" height={12} style={styles.personLine} />
      <Skeleton width="80%" height={10} style={styles.gapSmall} />
      <Skeleton width="50%" height={10} style={styles.gapSmall} />
      <Skeleton
        width="100%"
        height={32}
        borderRadius={16}
        style={styles.personButton}
      />
    </View>
  )
}

/** Dang Hub "People near you": a horizontal row of cards, then a two-column grid. */
export function PeopleNearbySkeleton({ page = true }: { page?: boolean }) {
  const theme = useTheme()
  return (
    <View
      style={
        page ? [styles.pageGrey, { backgroundColor: theme.bgAlt }] : undefined
      }
      {...busy}
    >
      {page ? <ChipRow count={5} /> : null}
      <View style={styles.sectionHeader}>
        <Skeleton width={140} height={12} />
        <Skeleton width={48} height={10} />
      </View>
      <View style={styles.horizontalRow}>
        <PersonCardSkeleton width={150} />
        <PersonCardSkeleton width={150} />
        <PersonCardSkeleton width={150} />
      </View>
      <View style={styles.sectionHeader}>
        <Skeleton width={160} height={12} />
        <Skeleton width={48} height={10} />
      </View>
      <View style={styles.grid}>
        <PersonCardSkeleton width="48%" />
        <PersonCardSkeleton width="48%" />
      </View>
    </View>
  )
}

/** Chat thread: header with the other person, alternating message bubbles, a voice note, a media card and the composer. */
export function ChatThreadSkeleton() {
  const theme = useTheme()
  return (
    <SafeAreaView
      style={[styles.chatPage, { backgroundColor: theme.bg }]}
      edges={['top', 'bottom']}
      {...busy}
    >
      <View style={[styles.chatHeader, { borderBottomColor: theme.border }]}>
        <Skeleton width={36} height={36} borderRadius={18} />
        <Skeleton width={40} height={40} borderRadius={20} />
        <View style={styles.chatHeaderText}>
          <Skeleton width="50%" height={14} />
          <Skeleton width="25%" height={10} />
        </View>
      </View>
      <View style={styles.chatBody}>
        <Skeleton
          width={160}
          height={36}
          borderRadius={18}
          style={styles.bubbleRight}
        />
        <Skeleton
          width={230}
          height={56}
          borderRadius={16}
          style={styles.bubbleRight}
        />
        <Skeleton width={220} height={70} borderRadius={16} />
        <Skeleton width={150} height={48} borderRadius={16} />
        <Skeleton width="85%" height={28} borderRadius={14} />
        <Skeleton
          width={240}
          height={160}
          borderRadius={16}
          style={styles.bubbleRight}
        />
      </View>
      <View style={styles.composer}>
        <Skeleton width={36} height={36} borderRadius={18} />
        <Skeleton height={44} borderRadius={22} style={styles.composerField} />
        <Skeleton width={44} height={44} borderRadius={22} />
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  pageGrey: { flex: 1, paddingTop: 12 },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  listGap: { gap: 12, paddingHorizontal: 16 },
  gapTop: { marginTop: 10 },
  gapSmall: { marginTop: 6 },
  avatarStack: { flexDirection: 'row', alignItems: 'center' },
  avatarOverlap: { borderWidth: 2 },
  spaceCard: {
    flexDirection: 'row',
    borderRadius: 16,
    overflow: 'hidden',
    minHeight: 120,
  },
  spaceThumb: { width: 96 },
  spaceBody: { flex: 1, padding: 12, gap: 8, justifyContent: 'center' },
  cover: {
    height: 120,
    justifyContent: 'flex-start',
  },
  coverActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  profileHeader: { padding: 16, gap: 4 },
  profileMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
  },
  tabs: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 12,
  },
  tab: { alignItems: 'center', gap: 6 },
  tabUnderline: {
    height: 2,
    width: '100%',
    borderRadius: 1,
  },
  postRow: { borderRadius: 16, padding: 14 },
  postHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  postMeta: { flex: 1, gap: 6 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginTop: 16,
    marginBottom: 10,
  },
  horizontalRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 16 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    rowGap: 12,
  },
  personCard: {
    borderRadius: 16,
    paddingBottom: 12,
    paddingHorizontal: 10,
    alignItems: 'stretch',
  },
  personBanner: {
    height: 64,
    marginHorizontal: -10,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  personAvatarWrap: { alignItems: 'center', marginTop: -28 },
  personLine: { alignSelf: 'center', marginTop: 8 },
  personButton: { marginTop: 10 },
  chatPage: { flex: 1 },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  chatHeaderText: { flex: 1, gap: 6 },
  chatBody: {
    flex: 1,
    gap: 14,
    paddingHorizontal: 16,
    paddingTop: 20,
    alignItems: 'flex-start',
  },
  bubbleRight: { alignSelf: 'flex-end' },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  composerField: { flex: 1 },
})
