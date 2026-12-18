import * as DocumentPicker from 'expo-document-picker'

export type PickFileResult =
  | {
      status: 'success'
      uri: string
      name: string
      mimeType?: string
      size?: number
    }
  | { status: 'canceled' }

/** Opens the device file browser (documents, audio, PDFs, any file type). */
export async function pickFileFromDevice(): Promise<PickFileResult> {
  const result = await DocumentPicker.getDocumentAsync({
    type: '*/*',
    copyToCacheDirectory: true,
  })
  if (result.canceled || !result.assets?.[0]) return { status: 'canceled' }
  const asset = result.assets[0]
  return {
    status: 'success',
    uri: asset.uri,
    name: asset.name,
    mimeType: asset.mimeType,
    size: asset.size,
  }
}

export type PickFilesResult =
  | {
      status: 'success'
      files: Array<{
        uri: string
        name: string
        mimeType?: string
        size?: number
      }>
    }
  | { status: 'canceled' }

/** Opens the file browser and allows several files at once. */
export async function pickFilesFromDevice(): Promise<PickFilesResult> {
  const result = await DocumentPicker.getDocumentAsync({
    type: '*/*',
    multiple: true,
    copyToCacheDirectory: true,
  })
  if (result.canceled || !result.assets?.length) return { status: 'canceled' }
  return {
    status: 'success',
    files: result.assets.map((a) => ({
      uri: a.uri,
      name: a.name,
      mimeType: a.mimeType,
      size: a.size,
    })),
  }
}
