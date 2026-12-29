import { comingSoon } from '@/components/ui/comingSoon'
import { openImageViewer } from '@/components/ui/ImageViewer'
import { SwipeTabs } from '@/components/ui/SwipeTabs'
import { useTheme } from '@/hooks/use-theme'
import { useMemo, useState } from 'react'
import { Image } from 'expo-image'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { Icon } from '@/components/ui/Icon'
import type { SymbolViewProps } from 'expo-symbols'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Text } from '@/components/ui/Text'
import { colors } from '@/theme/colors'
import type { CircleSession, MediaItem, ChatMessage } from '@/types/chat'
import { useChatClient, useChatThread } from '@/lib/chat/useChat'
import { initialsOf } from '@/lib/initials'

type MediaTab = 'gallery' | 'docs' | 'links' | 'events'

function groupByDate<T extends { dateGroup: string }>(items: T[]) {
  const groups: Record<string, T[]> = {}
  for (const item of items) {
    groups[item.dateGroup] = groups[item.dateGroup] ?? []
    groups[item.dateGroup].push(item)
  }
  return groups
}

const FILE_ICONS: Record<string, SymbolViewProps['name']> = {
  doc: 'doc.text.fill',
  link: 'link',
}

/** Gallery, docs and links for a chat, built from the photos, files and link previews in its messages. */
function mediaItemsFrom(
  messages: ChatMessage[],
  threadId: string,
): MediaItem[] {
  const items: MediaItem[] = []
  let dateGroup = 'Earlier'
  for (const m of messages) {
    if (m.dateLabel) dateGroup = m.dateLabel
    const base = {
      threadId,
      fromMe: m.fromMe,
      senderName: m.senderName ?? '',
      dateGroup,
    }
    if (m.image) {
      items.push({
        ...base,
        id: `${m.id}-image`,
        kind: 'image',
        imageUrl: m.image.url,
      })
    }
    if (m.file) {
      items.push({
        ...base,
        id: `${m.id}-file`,
        kind: 'doc',
        title: m.file.name,
        url: m.file.url,
      })
    }
    if (m.link) {
      items.push({
        ...base,
        id: `${m.id}-link`,
        kind: 'link',
        title: m.link.title,
        subtitle: m.link.url,
        url: m.link.url,
        imageUrl: m.link.imageUrl,
      })
    }
  }
  return items
}

export default function ChatMediaScreen() {
  const theme = useTheme()
  const { id, tab: initialTab } = useLocalSearchParams<{
    id: string
    tab?: string
  }>()
  const [tab, setTab] = useState<MediaTab>(
    (initialTab as MediaTab) ?? 'gallery',
  )
  const { client, userId } = useChatClient()
  const { messages } = useChatThread(client, id, userId)
  const items = useMemo(() => mediaItemsFrom(messages, id), [messages, id])
  // No API endpoint yet for events.
  const session = undefined as CircleSession | undefined

  const galleryItems = items.filter(
    (i) => i.kind === 'image' || i.kind === 'video',
  )
  const docsItems = groupByDate(items.filter((i) => i.kind === 'doc'))
  const linksItems = groupByDate(
    items.filter((i) => i.kind === 'link' || i.kind === 'doc'),
  )

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: theme.bg },
        { backgroundColor: theme.bg },
      ]}
      edges={['top']}
    >
      <View style={styles.header}>
        <Pressable
          style={[
            styles.iconButton,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
          onPress={() => router.back()}
          hitSlop={8}
        >
          <Icon name="chevron.left" size={18} tintColor={theme.text} />
        </Pressable>
        <Text variant="h3" style={styles.title}>
          Media
        </Text>
        <Pressable
          style={[
            styles.iconButton,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Search media"
          onPress={() => comingSoon('Search')}
        >
          <Icon name="magnifyingglass" size={17} tintColor={theme.text} />
        </Pressable>
      </View>

      <SwipeTabs
        tabs={[
          { value: 'gallery', label: 'Gallery' },
          { value: 'docs', label: 'Docs' },
          { value: 'links', label: 'Links' },
          { value: 'events', label: 'Events' },
        ]}
        value={tab}
        onChange={setTab}
        style={styles.tabsRow}
      >
        {(page) => (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            {page === 'gallery' && (
              <View style={styles.grid}>
                {galleryItems.map((item, index) => (
                  <Pressable
                    key={item.id}
                    style={styles.gridTile}
                    accessibilityRole="image"
                    accessibilityLabel="Open photo"
                    onPress={() =>
                      openImageViewer(
                        galleryItems.flatMap((g) =>
                          g.imageUrl ? [g.imageUrl] : [],
                        ),
                        index,
                      )
                    }
                  >
                    <Image
                      source={{ uri: item.imageUrl }}
                      style={styles.gridImage}
                      contentFit="cover"
                    />
                    {item.kind === 'video' && (
                      <View style={styles.playOverlay}>
                        <Icon
                          name="play.fill"
                          size={20}
                          tintColor={colors.light.neutral.white}
                        />
                      </View>
                    )}
                  </Pressable>
                ))}
              </View>
            )}

            {page === 'docs' &&
              Object.entries(docsItems).map(([group, groupItems]) => (
                <View key={group}>
                  <Text variant="label" style={styles.groupLabel}>
                    {group}
                  </Text>
                  {groupItems.map((item) => (
                    <FileRow key={item.id} item={item} />
                  ))}
                </View>
              ))}

            {page === 'links' &&
              Object.entries(linksItems).map(([group, groupItems]) => (
                <View key={group}>
                  <Text variant="label" style={styles.groupLabel}>
                    {group}
                  </Text>
                  {groupItems.map((item) =>
                    item.kind === 'link' && item.imageUrl ? (
                      <LinkPreviewCard key={item.id} item={item} />
                    ) : (
                      <FileRow key={item.id} item={item} />
                    ),
                  )}
                </View>
              ))}

            {page === 'events' && session && (
              <>
                {session.upcomingEvent && (
                  <>
                    <Text variant="label" style={styles.groupLabel}>
                      Upcoming
                    </Text>
                    <View
                      style={[
                        styles.upcomingCard,
                        { backgroundColor: theme.surfaceAlt },
                        { backgroundColor: theme.surfaceAlt },
                      ]}
                    >
                      <Avatar
                        uri={session.upcomingEvent.hostAvatarUrl}
                        initials="EV"
                        size="md"
                      />
                      <View style={styles.upcomingInfo}>
                        <Text
                          style={[styles.upcomingTitle, { color: theme.text }]}
                        >
                          {session.upcomingEvent.title}
                        </Text>
                        <View style={styles.upcomingDateRow}>
                          <Icon
                            name="calendar"
                            size={11}
                            tintColor={theme.textSoft}
                          />
                          <Text
                            style={[
                              styles.upcomingDate,
                              { color: theme.textSoft },
                            ]}
                          >
                            {session.upcomingEvent.date}
                          </Text>
                        </View>
                      </View>
                      <Button
                        title="Going"
                        size="sm"
                        onPress={() => comingSoon('RSVP')}
                        icon={
                          <Icon
                            name="paperplane.fill"
                            size={11}
                            tintColor={colors.light.neutral.white}
                          />
                        }
                        style={styles.upcomingGoingButton}
                      />
                      <Pressable
                        style={[
                          styles.upcomingCancelButton,
                          { backgroundColor: theme.dangerSoft },
                        ]}
                        hitSlop={6}
                        accessibilityRole="button"
                        accessibilityLabel="Cancel RSVP"
                        onPress={() => comingSoon('Cancelling RSVPs')}
                      >
                        <Icon name="xmark" size={13} tintColor={theme.danger} />
                      </Pressable>
                    </View>
                  </>
                )}

                {!!session.pastRecordings?.length && (
                  <>
                    <View style={styles.pastHeaderRow}>
                      <Text variant="label" style={styles.groupLabelNoMargin}>
                        Past
                      </Text>
                      <Icon
                        name="chevron.right"
                        size={13}
                        tintColor={theme.textSoft}
                      />
                    </View>
                    {session.pastRecordings.map((rec) => (
                      <View key={rec.id} style={styles.recordingCard}>
                        <Text style={styles.recordingBadge}>Session Ended</Text>
                        <View style={styles.recordingHeaderRow}>
                          <Avatar
                            uri={rec.hostAvatarUrl}
                            initials={initialsOf(rec.hostName)}
                            size="md"
                          />
                          <View style={styles.recordingInfo}>
                            <Text
                              style={[
                                styles.recordingTitle,
                                { color: theme.text },
                              ]}
                            >
                              {rec.title}
                            </Text>
                            <View style={styles.upcomingDateRow}>
                              <Icon
                                name="calendar"
                                size={11}
                                tintColor={theme.textSoft}
                              />
                              <Text
                                style={[
                                  styles.upcomingDate,
                                  { color: theme.textSoft },
                                ]}
                              >
                                {rec.date}
                              </Text>
                            </View>
                            <Text
                              style={[
                                styles.recordingHost,
                                { color: theme.textMuted },
                              ]}
                            >
                              Hosted by{' '}
                              <Text
                                style={[
                                  styles.recordingHostBold,
                                  { color: theme.textAlt },
                                ]}
                              >
                                {rec.hostName}
                              </Text>
                            </Text>
                            <Text
                              style={[
                                styles.recordingAttendees,
                                { color: theme.textMuted },
                              ]}
                            >
                              {rec.attendeeCount} members attended
                            </Text>
                          </View>
                        </View>
                        <Button
                          title="Watch Recording"
                          variant="secondary"
                          style={[
                            styles.watchButton,
                            { backgroundColor: theme.bg },
                            { backgroundColor: theme.bg },
                          ]}
                          onPress={() => comingSoon('Recordings')}
                        />
                      </View>
                    ))}
                  </>
                )}
              </>
            )}
          </ScrollView>
        )}
      </SwipeTabs>
    </SafeAreaView>
  )
}

function FileRow({ item }: { item: MediaItem }) {
  const theme = useTheme()
  return (
    <View
      style={[
        styles.fileRow,
        { backgroundColor: theme.surfaceAlt },
        !item.fromMe && styles.fileRowFilled,
      ]}
    >
      <View style={styles.fileRowTop}>
        <Icon
          name={FILE_ICONS[item.kind] ?? 'doc.text.fill'}
          size={18}
          tintColor={
            item.fromMe ? colors.light.primary[500] : colors.light.neutral.white
          }
        />
        <View style={styles.fileInfo}>
          <Text
            style={
              item.fromMe
                ? [styles.fileTitle, { color: theme.text }]
                : styles.fileTitleInverse
            }
          >
            {item.title}
          </Text>
          <Text
            style={
              item.fromMe
                ? [styles.fileSubtitle, { color: theme.textMuted }]
                : styles.fileSubtitleInverse
            }
          >
            {item.subtitle ?? item.sizeLabel}
          </Text>
        </View>
        {item.kind === 'doc' && (
          <Icon
            name="arrow.down.circle"
            size={16}
            tintColor={item.fromMe ? theme.textMuted : 'rgba(255,255,255,0.8)'}
          />
        )}
      </View>
      {!!item.url && item.kind === 'link' && (
        <Text
          style={item.fromMe ? styles.fileUrl : styles.fileUrlInverse}
          numberOfLines={1}
        >
          {item.url}
        </Text>
      )}
      <View style={styles.fileFooterRow}>
        <Text
          style={
            item.fromMe
              ? [styles.fileSender, { color: theme.textSoft }]
              : styles.fileSenderInverse
          }
        >
          {item.senderName}
        </Text>
        <Icon
          name="checkmark"
          size={11}
          tintColor={item.fromMe ? theme.textSoft : 'rgba(255,255,255,0.7)'}
        />
      </View>
    </View>
  )
}

function LinkPreviewCard({ item }: { item: MediaItem }) {
  const theme = useTheme()
  return (
    <View
      style={[
        styles.linkPreviewCard,
        { backgroundColor: theme.surfaceAlt },
        { backgroundColor: theme.surfaceAlt },
      ]}
    >
      <Image
        source={{ uri: item.imageUrl }}
        style={styles.linkPreviewImage}
        contentFit="cover"
      />
      <Text style={[styles.fileTitle, { color: theme.text }]}>
        {item.title}
      </Text>
      <Text style={styles.fileUrl}>{item.url}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  title: {
    fontSize: 18,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsRow: {
    paddingHorizontal: 20,
    marginTop: 16,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  gridTile: {
    width: '48%',
    aspectRatio: 1,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.light.primary[400],
    overflow: 'hidden',
  },
  gridImage: {
    width: '100%',
    height: '100%',
  },
  playOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  groupLabel: {
    marginBottom: 8,
    marginTop: 16,
  },
  groupLabelNoMargin: {
    marginBottom: 0,
  },
  fileRow: {
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
  },
  fileRowFilled: {
    backgroundColor: colors.light.primary[500],
  },
  fileRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  fileInfo: {
    flex: 1,
    gap: 1,
  },
  fileTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  fileTitleInverse: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.light.neutral.white,
  },
  fileSubtitle: {
    fontSize: 12,
  },
  fileSubtitleInverse: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.75)',
  },
  fileUrl: {
    fontSize: 12,
    color: colors.light.primary[500],
    marginTop: 6,
  },
  fileUrlInverse: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 6,
  },
  fileFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 8,
  },
  fileSender: {
    fontSize: 11,
  },
  fileSenderInverse: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.75)',
  },
  linkPreviewCard: {
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
    gap: 4,
  },
  linkPreviewImage: {
    width: '100%',
    height: 130,
    borderRadius: 10,
    marginBottom: 6,
  },
  upcomingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    padding: 12,
  },
  upcomingInfo: {
    flex: 1,
    gap: 3,
  },
  upcomingTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  upcomingDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  upcomingDate: {
    fontSize: 11,
  },
  upcomingGoingButton: {
    borderRadius: 999,
  },
  upcomingCancelButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pastHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
    marginBottom: 8,
  },
  recordingCard: {
    backgroundColor: colors.light.primary[50],
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
  },
  recordingBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.light.primary[500],
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  recordingHeaderRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  recordingInfo: {
    flex: 1,
    gap: 3,
  },
  recordingTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  recordingHost: {
    fontSize: 12,
    marginTop: 2,
  },
  recordingHostBold: {
    fontWeight: '700',
  },
  recordingAttendees: {
    fontSize: 12,
  },
  watchButton: {
    borderRadius: 999,
  },
})
