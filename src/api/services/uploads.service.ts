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

interface StartUploadResponse {
  id: string
  uploadUrl: string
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

export interface UploadsService {
  uploadImage: (
    localUri: string,
    purpose?: ImageUploadPurpose,
  ) => Promise<UploadedImage>
}

export function createUploadsService(
  client: ApiClientInterface = apiClient,
): UploadsService {
  return {
    uploadImage: async (localUri, purpose = POST_MEDIA_PURPOSE) => {
      const blob = await (await fetch(localUri)).blob()
      const contentType = blob.type || 'image/jpeg'

      const start = await client.post<StartUploadResponse>('/uploads', {
        purpose,
        contentType,
        sizeBytes: blob.size,
      })

      const put = await fetch(start.uploadUrl, {
        method: 'PUT',
        headers: start.headers ?? { 'Content-Type': contentType },
        body: blob,
      })
      if (!put.ok) throw new Error(`Photo upload failed (${put.status})`)

      const confirmed = await client.post<ConfirmUploadResponse>(
        `/uploads/${start.id}/confirm`,
      )
      return { uploadId: start.id, url: confirmed.url }
    },
  }
}

export const uploadsApi: UploadsService = createUploadsService()
