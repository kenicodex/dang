import * as ImagePicker from 'expo-image-picker'

type Aspect = [number, number]

/** Square crop for avatars and posts; pass a wider aspect (e.g. [16, 9]) for banners. */
function pickerOptions(aspect: Aspect): ImagePicker.ImagePickerOptions {
  return { mediaTypes: ['images'], allowsEditing: true, aspect, quality: 0.8 }
}

export type PickImageResult =
  | { status: 'success'; uri: string }
  | { status: 'canceled' }
  | { status: 'denied' }

/** Opens the device photo library and returns the picked image's local URI. */
export async function pickImageFromLibrary(
  aspect: Aspect = [1, 1],
): Promise<PickImageResult> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync()
  if (!permission.granted) return { status: 'denied' }

  const result = await ImagePicker.launchImageLibraryAsync(
    pickerOptions(aspect),
  )
  if (result.canceled || !result.assets?.[0]) return { status: 'canceled' }
  return { status: 'success', uri: result.assets[0].uri }
}

/** Opens the device camera and returns the captured image's local URI. */
export async function pickImageFromCamera(
  aspect: Aspect = [1, 1],
): Promise<PickImageResult> {
  const permission = await ImagePicker.requestCameraPermissionsAsync()
  if (!permission.granted) return { status: 'denied' }

  const result = await ImagePicker.launchCameraAsync(pickerOptions(aspect))
  if (result.canceled || !result.assets?.[0]) return { status: 'canceled' }
  return { status: 'success', uri: result.assets[0].uri }
}

export type PickedMedia = { uri: string; mimeType?: string; fileName?: string }

export type PickMediaResult =
  | { status: 'success'; items: PickedMedia[] }
  | { status: 'canceled' }
  | { status: 'denied' }

/** Opens the library to pick several photos and videos at once (up to `limit`). */
export async function pickMediaFromLibrary(
  limit: number,
): Promise<PickMediaResult> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync()
  if (!permission.granted) return { status: 'denied' }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images', 'videos'],
    allowsMultipleSelection: true,
    selectionLimit: limit,
    quality: 0.8,
  })
  if (result.canceled || !result.assets?.length) return { status: 'canceled' }
  return {
    status: 'success',
    items: result.assets.map((a) => ({
      uri: a.uri,
      mimeType: a.mimeType ?? undefined,
      fileName: a.fileName ?? undefined,
    })),
  }
}
