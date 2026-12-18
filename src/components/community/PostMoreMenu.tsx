import {
  ActionSheet,
  type ActionSheetAction,
} from '@/components/ui/ActionSheet'
import {
  useDeleteAnonymousPostMutation,
  useDeletePostMutation,
  useHidePostMutation,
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
  const [stage, setStage] = useState<Stage>('menu')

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
  const done = (message: string) => () => {
    showToast(message, 'success')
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
      const mutation = post.isAnonymous ? removeAnonymous : remove
      mutation.mutate(post.id, {
        onSuccess: done('Post deleted'),
        onError: fail,
      })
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
        save.mutate(
          { id: post.id, saved: !post.hasBookmarked },
          {
            onSuccess: done(
              post.hasBookmarked ? 'Removed from saved' : 'Saved',
            ),
            onError: fail,
          },
        )
        close()
      },
    },
    {
      label: 'Repost',
      onPress: () => {
        repost.mutate(
          { id: post.id },
          { onSuccess: done('Reposted'), onError: fail },
        )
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
        hide.mutate(
          { id: post.id, hidden: true },
          { onSuccess: done('Post hidden'), onError: fail },
        )
        close()
      },
    },
    ...(canMuteAuthor
      ? [
          {
            label: `Mute ${post.author?.displayName ?? 'this member'}`,
            onPress: () => {
              mute.mutate(
                { userId: post.authorId as string, muted: true },
                { onSuccess: done('Member muted'), onError: fail },
              )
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
              unpin.mutate(post.id, {
                onSuccess: done('Unpinned'),
                onError: fail,
              })
              close()
            },
          }
        : {
            label: 'Pin post',
            onPress: () => {
              pin.mutate(post.id, { onSuccess: done('Pinned'), onError: fail })
              close()
            },
          },
    )
    if (isPending) {
      menuActions.push(
        {
          label: 'Approve post',
          onPress: () => {
            approve.mutate(post.id, {
              onSuccess: done('Approved'),
              onError: fail,
            })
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
          report.mutate(
            { id: post.id, reason },
            {
              onSuccess: done('Thanks, our moderators will review it'),
              onError: fail,
            },
          )
          close()
        })
      : stage === 'reject'
        ? reasonActions(MODERATION_REASONS, (reason) => {
            reject.mutate(
              { id: post.id, reason },
              { onSuccess: done('Post rejected'), onError: fail },
            )
            close()
          })
        : stage === 'remove'
          ? reasonActions(MODERATION_REASONS, (reason) => {
              removeFromSpace.mutate(
                { id: post.id, input: { reason } },
                { onSuccess: done('Post removed'), onError: fail },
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
