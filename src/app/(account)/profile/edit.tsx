import { TextInput } from '@/components/ui/AppText'
import { comingSoon } from '@/components/ui/comingSoon'
import { Icon } from '@/components/ui/Icon'
import { useTheme } from '@/hooks/use-theme'
import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Image } from 'expo-image'

import { ApiError } from '@/api/client'
import {
  useHandleAvailability,
  useUpdateProfileMutation,
} from '@/api/hooks/users.hooks'
import { uploadsApi } from '@/api/services/uploads.service'
import {
  NO_PROFILE,
  PROFILE_INTERESTS,
} from '@/components/account/profile.data'
import { ActionSheet } from '@/components/ui/ActionSheet'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Text } from '@/components/ui/Text'
import { pickImageFromCamera, pickImageFromLibrary } from '@/lib/imagePicker'
import { initialsOf } from '@/lib/initials'
import { useAuthStore } from '@/store/useAuthStore'
import { useUIStore } from '@/store/useUIStore'
import { colors } from '@/theme/colors'

const BIO_LIMIT = 2000

export default function EditProfileScreen() {
  const theme = useTheme()
  const authUser = useAuthStore((s) => s.user)
  const profile = authUser ?? NO_PROFILE
  const showToast = useUIStore((s) => s.showToast)
  const { mutateAsync: updateProfile, isPending: isSaving } =
    useUpdateProfileMutation()

  const [name, setName] = useState(profile.displayName ?? '')
  // Legal first and last name. Prefilled from the profile, or split from the display name.
  const [firstName, setFirstName] = useState(
    profile.firstName ?? (profile.displayName ?? '').split(/\s+/)[0] ?? '',
  )
  const [lastName, setLastName] = useState(
    profile.lastName ??
      (profile.displayName ?? '').split(/\s+/).slice(1).join(' '),
  )
  const [username, setUsername] = useState(profile.handle ?? '')
  const [location, setLocation] = useState(profile.location ?? '')
  const [website, setWebsite] = useState(profile.website ?? '')
  const [bio, setBio] = useState(profile.bio ?? '')
  const [interests, setInterests] = useState<string[]>(profile.interests ?? [])
  const [photoSheetVisible, setPhotoSheetVisible] = useState(false)
  const [photoUri, setPhotoUri] = useState<string | null>(null)
  // True while a newly picked photo uploads, before the profile save starts.
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  // True when the user chose "Remove" so the save clears the stored avatar.
  const [removePhoto, setRemovePhoto] = useState(false)
  // Cover banner: a newly picked image, a flag to clear it, and its upload state.
  const [coverSheetVisible, setCoverSheetVisible] = useState(false)
  const [coverUri, setCoverUri] = useState<string | null>(null)
  const [removeCover, setRemoveCover] = useState(false)
  const [uploadingCover, setUploadingCover] = useState(false)
  const coverSource =
    coverUri ?? (removeCover ? undefined : (profile.coverImageUrl ?? undefined))

  const handlePickFromLibrary = async () => {
    const result = await pickImageFromLibrary()
    if (result.status === 'success') {
      setPhotoUri(result.uri)
      setRemovePhoto(false)
    } else if (result.status === 'denied') {
      showToast(
        'Please allow photo library access in Settings to choose a photo.',
        'error',
      )
    }
  }

  const handlePickFromCamera = async () => {
    const result = await pickImageFromCamera()
    if (result.status === 'success') {
      setPhotoUri(result.uri)
      setRemovePhoto(false)
    } else if (result.status === 'denied') {
      showToast(
        'Please allow camera access in Settings to take a photo.',
        'error',
      )
    }
  }

  // Covers are wide, so they use a 16:9 crop.
  const COVER_ASPECT: [number, number] = [16, 9]

  const handlePickCoverFromLibrary = async () => {
    const result = await pickImageFromLibrary(COVER_ASPECT)
    if (result.status === 'success') {
      setCoverUri(result.uri)
      setRemoveCover(false)
    } else if (result.status === 'denied') {
      showToast(
        'Please allow photo library access in Settings to choose a cover photo.',
        'error',
      )
    }
  }

  const handlePickCoverFromCamera = async () => {
    const result = await pickImageFromCamera(COVER_ASPECT)
    if (result.status === 'success') {
      setCoverUri(result.uri)
      setRemoveCover(false)
    } else if (result.status === 'denied') {
      showToast(
        'Please allow camera access in Settings to take a cover photo.',
        'error',
      )
    }
  }

  const toggleInterest = (interest: string) => {
    setInterests((current) =>
      current.includes(interest)
        ? current.filter((i) => i !== interest)
        : [...current, interest],
    )
  }

  const [debouncedUsername, setDebouncedUsername] = useState(username)
  useEffect(() => {
    const id = setTimeout(() => setDebouncedUsername(username), 400)
    return () => clearTimeout(id)
  }, [username])

  const usernameChanged =
    debouncedUsername.trim().toLowerCase() !==
    (profile.handle ?? '').trim().toLowerCase()
  const { data: handleAvailability, isFetching: isCheckingHandle } =
    useHandleAvailability(usernameChanged ? debouncedUsername : '')
  const usernameError =
    usernameChanged && handleAvailability && !handleAvailability.available
      ? 'That username is taken'
      : undefined
  const usernameHelper = !usernameChanged
    ? undefined
    : isCheckingHandle
      ? 'Checking availability…'
      : handleAvailability?.available
        ? 'Username is available'
        : undefined

  const handleSave = async () => {
    const [city, countryName] = location
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
    try {
      // Only a newly picked photo is uploaded. The upload id is what the profile stores.
      let avatarUploadId: string | undefined
      let uploadedAvatarUrl: string | undefined
      if (photoUri && photoUri !== profile.avatarUrl) {
        setUploadingPhoto(true)
        try {
          const avatar = await uploadsApi.uploadImage(photoUri, 'AVATAR')
          avatarUploadId = avatar.uploadId
          uploadedAvatarUrl = avatar.url
        } finally {
          setUploadingPhoto(false)
        }
      }
      // Send every profile field the API accepts. Fields without an input here are
      // sent back with their stored value, so saving never clears them.
      const trimmedName = name.trim()
      const websiteUrl = website.trim() || undefined
      const storedLinks = profile.links ?? []
      // The website is the first link; other stored links are kept as they were.
      const links = websiteUrl
        ? [websiteUrl, ...storedLinks.filter((l) => l !== profile.website)]
        : storedLinks
      // A newly picked cover is uploaded too; its URL is shown straight after the save.
      let coverUploadId: string | undefined
      let uploadedCoverUrl: string | undefined
      if (coverUri && coverUri !== profile.coverImageUrl) {
        setUploadingCover(true)
        try {
          const cover = await uploadsApi.uploadImage(coverUri, 'PROFILE_COVER')
          coverUploadId = cover.uploadId
          uploadedCoverUrl = cover.url
        } finally {
          setUploadingCover(false)
        }
      }
      await updateProfile({
        displayName: trimmedName,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        handle: username.trim(),
        websiteUrl,
        links,
        bio: bio.trim() || undefined,
        city,
        country: countryName,
        interests,
        jobTitle: profile.jobTitle,
        runsBusiness: profile.runsBusiness,
        industry: profile.industry,
        businessStage: profile.businessStage,
        timezone:
          profile.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
        faithTradition: profile.faithTradition,
        avatarUploadId,
        removeAvatar: removePhoto && !avatarUploadId ? true : undefined,
        coverUploadId,
        removeCover: removeCover && !coverUploadId ? true : undefined,
      })
      // Show the saved images at once. The save response can be partial, so apply the
      // URLs the uploads returned, and clear any image the user removed.
      useAuthStore.setState((prev) =>
        prev.user
          ? {
              ...prev,
              user: {
                ...prev.user,
                avatarUrl:
                  uploadedAvatarUrl ??
                  (removePhoto && !avatarUploadId
                    ? undefined
                    : prev.user.avatarUrl),
                coverImageUrl:
                  uploadedCoverUrl ??
                  (removeCover && !coverUploadId
                    ? undefined
                    : prev.user.coverImageUrl),
              },
            }
          : prev,
      )
      router.back()
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Could not save your profile. Please try again.'
      showToast(message, 'error')
    }
  }

  return (
    <SafeAreaView
      style={[
        styles.root,
        { backgroundColor: theme.bgAlt },
        { backgroundColor: theme.bgAlt },
      ]}
      edges={['top']}
    >
      <View style={styles.header}>
        <Pressable
          style={[
            styles.headerButton,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
          onPress={() => router.back()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Icon name="chevron.left" size={18} tintColor={theme.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.text }]}>
          Edit Profile
        </Text>
        <Pressable
          style={[
            styles.headerButton,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
          accessibilityRole="button"
          accessibilityLabel="More options"
          onPress={() => comingSoon('More options')}
        >
          <Icon name="ellipsis" size={18} tintColor={theme.text} />
        </Pressable>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <Pressable
          style={[styles.coverWrap, { backgroundColor: theme.surface }]}
          onPress={() => setCoverSheetVisible(true)}
          accessibilityRole="button"
          accessibilityLabel="Change cover photo"
        >
          {!!coverSource && (
            <Image
              source={{ uri: coverSource }}
              style={styles.coverImage}
              contentFit="cover"
            />
          )}
          <View style={styles.coverBadge}>
            <Icon
              name="camera.fill"
              size={12}
              tintColor={colors.light.neutral.white}
            />
            <Text style={styles.coverBadgeText}>Edit cover</Text>
          </View>
          {uploadingCover && (
            <View
              style={styles.coverUploading}
              accessibilityLabel="Uploading cover"
            >
              <ActivityIndicator color="#FFFFFF" />
            </View>
          )}
        </Pressable>

        <View style={styles.avatarSection}>
          <View style={styles.avatarWrap}>
            <Avatar
              uri={photoUri ?? (removePhoto ? undefined : profile.avatarUrl)}
              initials={initialsOf(profile.displayName)}
              size="xl"
            />
            {uploadingPhoto && (
              <View
                style={styles.avatarUploading}
                accessibilityLabel="Uploading photo"
              >
                <ActivityIndicator color="#FFFFFF" />
              </View>
            )}
            <Pressable
              style={styles.cameraBadge}
              onPress={() => setPhotoSheetVisible(true)}
              hitSlop={4}
              accessibilityRole="button"
              accessibilityLabel="Change photo"
            >
              <Icon
                name="camera.fill"
                size={12}
                tintColor={colors.light.neutral.white}
              />
            </Pressable>
          </View>
          <Pressable onPress={() => setPhotoSheetVisible(true)}>
            <Text style={styles.changePhoto}>Change Photo</Text>
          </Pressable>
        </View>

        <Pressable
          style={[
            styles.businessBanner,
            { backgroundColor: theme.brandSoft, borderColor: theme.brandText },
          ]}
          onPress={() => router.push('/(account)/business')}
          accessibilityRole="button"
          accessibilityLabel="Complete your business profile"
        >
          <Text style={[styles.businessBannerText, { color: theme.brandText }]}>
            Complete your business profile
          </Text>
          <Icon name="chevron.right" size={14} tintColor={theme.brandText} />
        </Pressable>

        <View style={styles.form}>
          <Input
            label="First name"
            value={firstName}
            onChangeText={setFirstName}
            containerStyle={styles.field}
          />
          <Input
            label="Last name"
            value={lastName}
            onChangeText={setLastName}
            containerStyle={styles.field}
          />
          <Input
            label="Display name"
            value={name}
            onChangeText={setName}
            containerStyle={styles.field}
          />
          <Input
            label="Username"
            value={username}
            onChangeText={setUsername}
            containerStyle={styles.field}
            error={usernameError}
            helperText={usernameHelper}
            autoCapitalize="none"
          />

          <Input
            label="Location"
            value={location}
            onChangeText={setLocation}
            containerStyle={styles.field}
            placeholder="City, Country"
          />
          <Input
            label="Website"
            value={website}
            onChangeText={setWebsite}
            containerStyle={styles.field}
            autoCapitalize="none"
          />

          <View style={styles.field}>
            <Text style={[styles.label, { color: theme.textMuted }]}>
              Bio{' '}
              <Text style={[styles.optional, { color: theme.textSoft }]}>
                (Optional)
              </Text>
            </Text>
            <TextInput
              value={bio}
              onChangeText={setBio}
              placeholder="Enter a description..."
              placeholderTextColor={theme.textSoft}
              multiline
              maxLength={BIO_LIMIT}
              textAlignVertical="top"
              style={[
                [
                  styles.bioInput,
                  { borderColor: theme.border, color: theme.text },
                ],
                { backgroundColor: theme.surface },
                { backgroundColor: theme.surface },
              ]}
            />
            <Text style={[styles.counter, { color: theme.textSoft }]}>
              {bio.length}/{BIO_LIMIT}
            </Text>
          </View>

          <View
            style={[
              [styles.interestsCard, { borderColor: theme.border }],
              { backgroundColor: theme.surface },
              { backgroundColor: theme.surface },
            ]}
          >
            <Text style={[styles.interestsTitle, { color: theme.text }]}>
              My Interest
            </Text>
            <View style={styles.tagsRow}>
              {PROFILE_INTERESTS.map((interest) => {
                const selected = interests.includes(interest)
                return (
                  <Pressable
                    key={interest}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: selected }}
                    style={[
                      styles.tag,
                      { backgroundColor: theme.brandSoft },
                      selected && styles.tagSelected,
                    ]}
                    onPress={() => toggleInterest(interest)}
                  >
                    <Text
                      style={[
                        [styles.tagLabel, { color: theme.textMuted }],
                        selected && styles.tagLabelSelected,
                      ]}
                    >
                      {interest}
                    </Text>
                  </Pressable>
                )
              })}
            </View>
          </View>

          <Button
            title="Save"
            style={[
              styles.saveButton,
              { backgroundColor: colors.light.primary[500] },
            ]}
            loading={isSaving || uploadingPhoto}
            disabled={!!usernameError || uploadingPhoto}
            onPress={handleSave}
          />
        </View>
      </ScrollView>

      <ActionSheet
        visible={coverSheetVisible}
        onClose={() => setCoverSheetVisible(false)}
        actions={[
          { label: 'Photo Library', onPress: handlePickCoverFromLibrary },
          { label: 'Camera', onPress: handlePickCoverFromCamera },
          {
            label: 'Remove Cover',
            destructive: true,
            onPress: () => {
              setCoverUri(null)
              setRemoveCover(true)
            },
          },
        ]}
      />

      <ActionSheet
        visible={photoSheetVisible}
        onClose={() => setPhotoSheetVisible(false)}
        actions={[
          { label: 'Photo Library', onPress: handlePickFromLibrary },
          { label: 'Camera', onPress: handlePickFromCamera },
          {
            label: 'Remove',
            onPress: () => {
              setPhotoUri(null)
              setRemovePhoto(true)
            },
            destructive: true,
          },
        ]}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
  },
  scrollContent: {
    paddingBottom: 40,
  },
  coverWrap: {
    height: 150,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  coverImage: {
    ...StyleSheet.absoluteFill,
  },
  coverBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-end',
    margin: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  coverBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
  },
  coverUploading: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  businessBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
  },
  businessBannerText: {
    fontSize: 15,
    fontWeight: '600',
  },
  avatarSection: {
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 20,
    gap: 8,
  },
  avatarWrap: {
    width: 104,
    height: 104,
  },
  avatarUploading: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 52,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.light.primary[500],
    borderWidth: 2,
    borderColor: colors.light.bgAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  changePhoto: {
    color: colors.light.primary[500],
    fontWeight: '600',
  },
  form: {
    paddingHorizontal: 24,
  },
  field: {
    marginBottom: 14,
  },
  label: {
    marginBottom: 6,
  },
  optional: {
    fontStyle: 'italic',
  },
  phoneRow: {
    flexDirection: 'row',
    gap: 10,
  },
  countryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
  },
  countryCode: {
    fontSize: 15,
  },
  phoneInput: {
    flex: 1,
    height: 48,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 15,
  },
  bioInput: {
    minHeight: 110,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 15,
  },
  counter: {
    alignSelf: 'flex-end',
    marginTop: 4,
    fontSize: 12,
  },
  interestsCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 6,
    marginBottom: 20,
  },
  interestsTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 12,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  tagSelected: {
    backgroundColor: colors.light.primary[500],
  },
  tagLabel: {
    fontSize: 13,
  },
  tagLabelSelected: {
    color: colors.light.neutral.white,
    fontWeight: '600',
  },
  saveButton: {
    marginTop: 4,
  },
  countryList: {
    maxHeight: 420,
  },
  countryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  countryName: {
    fontSize: 15,
  },
  countryDial: {
    fontSize: 15,
  },
})
