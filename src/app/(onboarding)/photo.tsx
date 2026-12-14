import { useTheme } from '@/hooks/use-theme'
import { useState } from 'react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Image } from 'expo-image'
import { Icon } from '@/components/ui/Icon'
import { Pressable, StyleSheet, View } from 'react-native'

import { Text } from '@/components/ui/Text'
import { ActionSheet } from '@/components/ui/ActionSheet'
import { FlowScreen } from '@/components/flow/FlowScreen'
import { StepHeader } from '@/components/flow/StepHeader'
import { NextFab } from '@/components/flow/NextFab'
import { pickImageFromCamera, pickImageFromLibrary } from '@/lib/imagePicker'
import { useUIStore } from '@/store'
import { colors } from '@/theme/colors'

export default function PhotoStepScreen() {
  const theme = useTheme()
  const router = useRouter()
  const params = useLocalSearchParams<{
    email?: string
    password?: string
    phone?: string
    name?: string
  }>()
  const showToast = useUIStore((s) => s.showToast)
  const [photoUri, setPhotoUri] = useState<string | null>(null)
  const [sheetVisible, setSheetVisible] = useState(false)

  // Photo is optional. Next and Skip both move on to the location step.
  // The photo is uploaded on the plan step, once the account exists and the user is signed in.
  const goNext = () =>
    router.push({
      pathname: '/(onboarding)/location',
      params: { ...params, photoUri: photoUri ?? undefined },
    })

  const handlePickFromLibrary = async () => {
    const result = await pickImageFromLibrary()
    if (result.status === 'success') setPhotoUri(result.uri)
    else if (result.status === 'denied') {
      showToast(
        'Please allow photo library access in Settings to choose a photo.',
        'error',
      )
    }
  }

  const handlePickFromCamera = async () => {
    const result = await pickImageFromCamera()
    if (result.status === 'success') setPhotoUri(result.uri)
    else if (result.status === 'denied') {
      showToast(
        'Please allow camera access in Settings to take a photo.',
        'error',
      )
    }
  }

  return (
    <FlowScreen>
      <StepHeader
        onBack={() => router.back()}
        progress={2 / 5}
        rightSlot={
          <Pressable onPress={goNext}>
            <Text style={[styles.skip, { color: theme.textMuted }]}>Skip</Text>
          </Pressable>
        }
      />

      <View style={styles.container}>
        <Text style={styles.emoji}>📸</Text>
        <Text variant="h2">Show us that beautiful face</Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>
          Your photo helps sisters recognise you. You can always change it
          later.
        </Text>

        <View style={styles.avatarArea}>
          <View style={styles.avatarRing} pointerEvents="none" />
          <Pressable
            style={[styles.avatarCircle, !photoUri && styles.avatarEmpty]}
            onPress={() => setSheetVisible(true)}
          >
            {photoUri ? (
              <Image
                source={{ uri: photoUri }}
                style={styles.avatarImage}
                contentFit="cover"
              />
            ) : (
              <Icon
                name="person.fill"
                size={40}
                tintColor={colors.light.primary[300]}
              />
            )}
          </Pressable>
          <Pressable
            style={[styles.addBadge, { borderColor: theme.bg }]}
            onPress={() => setSheetVisible(true)}
          >
            <Icon
              name="plus"
              size={16}
              tintColor={colors.light.neutral.white}
              weight="bold"
            />
          </Pressable>
        </View>

        <Text style={[styles.hint, { color: theme.textSoft }]}>
          Choose a clear photo where your face is visible. No logos or group
          shots.
        </Text>
      </View>

      <View style={styles.fabRow}>
        <NextFab onPress={goNext} />
      </View>

      <ActionSheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
        actions={[
          { label: 'Photo Library', onPress: handlePickFromLibrary },
          { label: 'Camera', onPress: handlePickFromCamera },
          ...(photoUri
            ? [
                {
                  label: 'Remove',
                  onPress: () => setPhotoUri(null),
                  destructive: true,
                },
              ]
            : []),
        ]}
      />
    </FlowScreen>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  skip: {
    fontWeight: '600',
  },
  emoji: {
    fontSize: 36,
    lineHeight: 44,
    marginBottom: 12,
  },
  subtitle: {
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 40,
    paddingHorizontal: 8,
  },
  // The area is larger than the photo so the dashed ring sits outside the photo and is not cut off.
  avatarArea: {
    width: 136,
    height: 136,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarRing: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 68,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.light.primary[200],
  },
  avatarCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  // The tint only shows while there is no photo, so it never peeks out around a picked image.
  avatarEmpty: {
    backgroundColor: colors.light.primary[50],
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 60,
  },
  addBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.light.primary[500],
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
  },
  hint: {
    textAlign: 'center',
    fontSize: 13,
    marginTop: 24,
    paddingHorizontal: 24,
  },
  fabRow: {
    alignItems: 'flex-end',
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
})
