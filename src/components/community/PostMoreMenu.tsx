import {
  ActionSheet,
  type ActionSheetAction,
} from '@/components/ui/ActionSheet'
import {
  postsKeys,
  useDeleteAnonymousPostMutation,
  useDeletePostMutation,
  useHidePostMutation,
  useMutedMembers,
  useMuteMemberMutation,
  usePinPostMutation,
  useRejectPostMutation,
  useRemoveSpacePostMutation,
  useApprovePostMutation,
  useReportPostMutation,
  useRepostMutation,
  useSavePostMutation,
  useUnpinPostMutation,
} from '@/api/hooks/posts.hooks'
import { useUIStore } from '@/store/useUIStore'
import { useAuthStore } from '@/store/useAuthStore'
import type { Post } from '@/types/community'
import { router } from 'expo-router'
import { Alert, Share } from 'react-native'
import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'

const REPORT_REASONS = [
  'Harassment or bullying',
  'Spam or scam',
  'Hate or abuse',
  'Misinformation',
  'Something else',
]
const MODERATION_REASONS = [
  'Off-topic for this space',
  'Harmful or unsafe content',
  'Breaks community guidelines',
  'Duplicate post',
]

/** Bodies can carry HTML; the editor works on plain text. */
function plainText(html: string) {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .trim()
}

type Stage = 'menu' | 'report' | 'reject' | 'remove'

interface PostMoreMenuProps {
  post: Post
  visible: boolean
  onClose: () => void
}

/**
 * The popup behind the 3-dots button on a post. Actions depend on who is looking:
 * everyone can save, repost, share, hide, mute and report; authors can edit or
 * delete; moderators can pin, approve, reject or remove.
 */
export function PostMoreMenu({ post, visible, onClose }: PostMoreMenuProps) {
  const user = useAuthStore((s) => s.user)
  const showToast = useUIStore((s) => s.showToast)
  const queryClient = useQueryClient()
  const [stage, setStage] = useState<Stage>('menu')
  const mutedMembers = useMutedMembers()

  const save = useSavePostMutation()
  const repost = useRepostMutation()
  const hide = useHidePostMutation()
  const mute = useMuteMemberMutation()
  const report = useReportPostMutation()
  const remove = useDeletePostMutation()
  const removeAnonymous = useDeleteAnonymousPostMutation()
  const pin = usePinPostMutation()
  const unpin = useUnpinPostMutation()
  const approve = useApprovePostMutation()
  const reject = useRejectPostMutation()
  const removeFromSpace = useRemoveSpacePostMutation()

  const fail = (e: unknown) =>
    showToast(e instanceof Error ? e.message : 'Something went wrong.', 'error')

  /**
   * Runs an action right away: the confirmation shows at once, and the request is
   * queued behind earlier post actions. A failed request shows an error toast.
   */
  const queue = <T,>(
    mutate: (input: T, options: { onError: (e: unknown) => void }) => void,
    input: T,
    message: string,
  ) => {
    showToast(message, 'success')
    mutate(input, { onError: fail })
  }

  const isMuted =
    !!post.authorId &&
    (mutedMembers.data ?? []).some((m) => m.id === post.authorId)

  /** Mutes or unmutes the author in the cache straight away, rolling back if the request fails. */
  const setMuted = (userId: string, muted: boolean) => {
    const key = [...postsKeys.all, 'muted'] as const
    const previous = queryClient.getQueryData<{ id: string }[]>(key)
    queryClient.setQueryData<{ id: string }[]>(key, (list = []) =>
      muted
        ? [...list.filter((m) => m.id !== userId), { id: userId }]
        : list.filter((m) => m.id !== userId),
    )
    showToast(muted ? 'Member muted' : 'Member unmuted', 'success')
    mute.mutate(
      { userId, muted },
      {
        onError: (e) => {
          queryClient.setQueryData(key, previous)
          fail(e)
        },
      },
    )
  }

  const isOwn = !!user && post.authorId === user.id
  const canModerate =
    user?.role === 'moderator' ||
    user?.role === 'admin' ||
    user?.role === 'founder'
  const isPending = post.moderationStatus === 'pending'
  const canMuteAuthor = !isOwn && !post.isAnonymous && !!post.authorId

  const close = () => {
    setStage('menu')
    onClose()
  }

  const confirmDelete = () => {
    const doDelete = () => {
      if (post.isAnonymous)
        queue(removeAnonymous.mutate, post.id, 'Post deleted')
      else queue(remove.mutate, post.id, 'Post deleted')
      close()
    }
    Alert.alert('Delete post?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: doDelete },
    ])
  }

  const menuActions: ActionSheetAction[] = [
    {
      label: post.hasBookmarked ? 'Unsave post' : 'Save post',
      onPress: () => {
        queue(
          save.mutate,
          { id: post.id, saved: !post.hasBookmarked },
          post.hasBookmarked ? 'Removed from saved' : 'Saved',
        )
        close()
      },
    },
    {
      label: 'Repost',
      onPress: () => {
        queue(repost.mutate, { id: post.id }, 'Reposted')
        close()
      },
    },
    {
      label: 'Share',
      onPress: () => {
        void Share.share({ message: post.content }).catch(() => {})
        close()
      },
    },
    {
      label: 'Hide from my feed',
      onPress: () => {
        queue(hide.mutate, { id: post.id, hidden: true }, 'Post hidden')
        close()
      },
    },
    ...(canMuteAuthor
      ? [
          {
            label: `${isMuted ? 'Unmute' : 'Mute'} ${post.author?.displayName ?? 'this member'}`,
            onPress: () => {
              setMuted(post.authorId as string, !isMuted)
              close()
            },
          },
        ]
      : []),
    {
      label: 'Report post',
      onPress: () => setStage('report'),
    },
  ]

  if (isOwn) {
    menuActions.push({
      label: 'Edit post',
      onPress: () => {
        close()
        router.push({
          pathname: '/(community)/post/edit/[id]',
          params: { id: post.id, body: plainText(post.content) },
        })
      },
    })
    menuActions.push({
      label: 'Delete post',
      destructive: true,
      onPress: confirmDelete,
    })
  }

  if (canModerate) {
    menuActions.push(
      post.isPinned
        ? {
            label: 'Unpin post',
            onPress: () => {
              queue(unpin.mutate, post.id, 'Unpinned')
              close()
            },
          }
        : {
            label: 'Pin post',
            onPress: () => {
              queue(pin.mutate, post.id, 'Pinned')
              close()
            },
          },
    )
    if (isPending) {
      menuActions.push(
        {
          label: 'Approve post',
          onPress: () => {
            queue(approve.mutate, post.id, 'Approved')
            close()
          },
        },
        {
          label: 'Reject post',
          destructive: true,
          onPress: () => setStage('reject'),
        },
      )
    } else {
      menuActions.push({
        label: 'Remove from space',
        destructive: true,
        onPress: () => setStage('remove'),
      })
    }
  }

  const reasonActions = (
    reasons: string[],
    onPick: (reason: string) => void,
  ): ActionSheetAction[] =>
    reasons.map((reason) => ({ label: reason, onPress: () => onPick(reason) }))

  const actions =
    stage === 'report'
      ? reasonActions(REPORT_REASONS, (reason) => {
          queue(
            report.mutate,
            { id: post.id, reason },
            'Thanks, our moderators will review it',
          )
          close()
        })
      : stage === 'reject'
        ? reasonActions(MODERATION_REASONS, (reason) => {
            queue(reject.mutate, { id: post.id, reason }, 'Post rejected')
            close()
          })
        : stage === 'remove'
          ? reasonActions(MODERATION_REASONS, (reason) => {
              queue(
                removeFromSpace.mutate,
                { id: post.id, input: { reason } },
                'Post removed',
              )
              close()
            })
          : menuActions

  return (
    <ActionSheet
      visible={visible}
      onClose={() => (stage === 'menu' ? close() : setStage('menu'))}
      actions={actions}
      cancelLabel={stage === 'menu' ? 'Cancel' : 'Back'}
    />
  )
}
