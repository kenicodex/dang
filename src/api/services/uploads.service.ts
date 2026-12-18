import type { ApiClientInterface } from '@/api/client'
import { apiClient } from '@/api/client'

/**
 * Upload flow (see the backend docs for POST /uploads):
 * 1. POST /uploads returns a presigned S3 PUT URL (valid 5 minutes).
 * 2. PUT the file to that URL with exactly the returned headers.
 * 3. POST /uploads/:id/confirm marks the file ready and returns its public URL.
 *
 * ASSUMPTIONS to check against the backend: the response field names
 * (id, uploadUrl, headers, url) and the purpose value for post photos.
 */
export const POST_MEDIA_PURPOSE = 'POST_MEDIA'

/** POST /uploads response: the upload record plus a presigned PUT target. */
interface StartUploadResponse {
  upload: { id: string; url: string }
  uploadUrl: string
  method?: string
  headers?: Record<string, string>
}

interface ConfirmUploadResponse {
  id?: string
  url: string
}

export interface UploadedImage {
  uploadId: string
  url: string
}

export type ImageUploadPurpose =
  | typeof POST_MEDIA_PURPOSE
  | 'CHAT_GROUP_PHOTO'
  | 'SUPPORT_ATTACHMENT'
  | 'BUSINESS_LOGO'
  | 'BUSINESS_PROOF'
  | 'AVATAR'
  | 'PROFILE_COVER'

/** A local file to upload. The MIME type is used when the file does not report one. */
export interface LocalFile {
  uri: string
  name?: string
  mimeType?: string
}

export interface UploadsService {
  uploadImage: (
    localUri: string,
    purpose?: ImageUploadPurpose,
  ) => Promise<UploadedImage>
  /** Uploads any file type (image, video, audio, document) for a purpose. */
  uploadFile: (
    file: LocalFile,
    purpose?: ImageUploadPurpose,
  ) => Promise<UploadedImage>
}

export function createUploadsService(
  client: ApiClientInterface = apiClient,
): UploadsService {
  return {
    uploadImage: (localUri, purpose = POST_MEDIA_PURPOSE) =>
      uploadBlob(client, { uri: localUri, mimeType: 'image/jpeg' }, purpose),
    uploadFile: (file, purpose = POST_MEDIA_PURPOSE) =>
      uploadBlob(client, file, purpose),
  }
}

async function uploadBlob(
  client: ApiClientInterface,
  file: LocalFile,
  purpose: ImageUploadPurpose,
): Promise<UploadedImage> {
  {
    const blob = await (await fetch(file.uri)).blob()
    const contentType = file.mimeType || blob.type || 'application/octet-stream'

    // Each step names itself in its error, so a failure says which request broke.
    const start = await client
      .post<StartUploadResponse>('/uploads', {
        purpose,
        contentType,
        sizeBytes: blob.size,
      })
      .catch((e: Error) => {
        throw new Error(`Starting upload failed: ${e.message}`)
      })

    const put = await fetch(start.uploadUrl, {
      method: start.method ?? 'PUT',
      headers: start.headers ?? { 'Content-Type': contentType },
      body: blob,
    })
    if (!put.ok) throw new Error(`Upload failed (${put.status})`)

    // The upload id is the UUID at upload.id; the confirm path validates it.
    const uploadId = start.upload.id
    const confirmed = await client
      .post<ConfirmUploadResponse>(`/uploads/${uploadId}/confirm`)
      .catch((e: Error) => {
        throw new Error(`Confirming upload failed: ${e.message}`)
      })
    return { uploadId, url: confirmed.url ?? start.upload.url }
  }
}

export const uploadsApi: UploadsService = createUploadsService()
