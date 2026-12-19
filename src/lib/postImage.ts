import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'

/** A picked file that is ready to upload as a post attachment. */
export interface PreparedFile {
  uri: string
  name: string
  mimeType?: string
}

export type PrepareFileResult =
  | { status: 'ready'; file: PreparedFile }
  | { status: 'rejected'; reason: 'webp' }

const HEIC_PATTERN = /\.(heic|heif)$/i
const WEBP_PATTERN = /\.webp$/i

function isHeic(file: { name: string; mimeType?: string }) {
  return (
    file.mimeType === 'image/heic' ||
    file.mimeType === 'image/heif' ||
    HEIC_PATTERN.test(file.name)
  )
}

function isWebp(file: { name: string; mimeType?: string }) {
  return file.mimeType === 'image/webp' || WEBP_PATTERN.test(file.name)
}

/**
 * Prepares a picked file for a post. WebP is rejected. HEIC/HEIF is re-encoded
 * as a JPEG at the highest quality (compress 1), so it keeps the same visual
 * quality. Other files pass through unchanged.
 */
export async function prepareFileForPost(
  file: PreparedFile,
): Promise<PrepareFileResult> {
  if (isWebp(file)) return { status: 'rejected', reason: 'webp' }
  if (!isHeic(file)) return { status: 'ready', file }

  const image = await ImageManipulator.manipulate(file.uri).renderAsync()
  const saved = await image.saveAsync({
    format: SaveFormat.JPEG,
    compress: 1,
  })
  const baseName = file.name.replace(/\.(heic|heif)$/i, '')
  return {
    status: 'ready',
    file: {
      uri: saved.uri,
      name: `${baseName}.jpg`,
      mimeType: 'image/jpeg',
    },
  }
}
