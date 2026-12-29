import { router } from 'expo-router'

import {
  useImageViewerStore,
  type ImageViewerActions,
} from '@/store/useImageViewerStore'

/**
 * Opens the full-screen image page (src/app/image-viewer.tsx). Pass every image
 * in the set so the user can swipe between them.
 */
export const openImageViewer = (
  urls: string[],
  index = 0,
  actions?: ImageViewerActions,
) => {
  const safe = urls.filter(Boolean)
  if (safe.length === 0) return
  useImageViewerStore.getState().open(safe, index, actions)
  router.push('/image-viewer')
}
