import { comingSoon } from '@/components/ui/comingSoon'
import { useTheme } from '@/hooks/use-theme'
import { useEffect, useState } from 'react'
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native'
import { router } from 'expo-router'
import { Icon } from '@/components/ui/Icon'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Avatar } from '@/components/ui/Avatar'
import { Text } from '@/components/ui/Text'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Sheet } from '@/components/ui/Sheet'
import { ActionSheet } from '@/components/ui/ActionSheet'
import {
  NO_PROFILE,
  PROFILE_INTERESTS,
} from '@/components/account/profile.data'
import { ApiError } from '@/api/client'
import {
  useHandleAvailability,
  useUpdateProfileMutation,
} from '@/api/hooks/users.hooks'
import { pickImageFromCamera, pickImageFromLibrary } from '@/lib/imagePicker'
import { uploadsApi } from '@/api/services/uploads.service'
import { initialsOf } from '@/lib/initials'
import { COUNTRIES, DEFAULT_COUNTRY, type Country } from '@/constants/countries'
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

  const [name, setName] = useState(profile.displayName)
  const [username, setUsername] = useState(profile.handle)
  const [country, setCountry] = useState<Country>(DEFAULT_COUNTRY)
  const [phone, setPhone] = useState('')
  const [location, setLocation] = useState(profile.location ?? '')
  const [website, setWebsite] = useState(profile.website ?? '')
  const [bio, setBio] = useState(profile.bio ?? '')
  const [interests, setInterests] = useState<string[]>(profile.interests ?? [])
  const [photoSheetVisible, setPhotoSheetVisible] = useState(false)
  const [countrySheetVisible, setCountrySheetVisible] = useState(false)
  const [photoUri, setPhotoUri] = useState<string | null>(null)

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
    profile.handle.trim().toLowerCase()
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
      const avatarUploadId =
        photoUri && photoUri !== profile.avatarUrl
          ? (await uploadsApi.uploadImage(photoUri, 'AVATAR')).uploadId
          : undefined
      await updateProfile({
        displayName: name.trim(),
        handle: username.trim(),
        websiteUrl: website.trim() || undefined,
        bio: bio.trim() || undefined,
        city,
        country: countryName,
        interests,
        avatarUploadId,
      })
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
        <View style={styles.avatarSection}>
          <View style={styles.avatarWrap}>
            <Avatar
              uri={photoUri ?? profile.avatarUrl}
              initials={initialsOf(profile.displayName)}
              size="xl"
            />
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

        <View style={styles.form}>
          <Input
            label="Name"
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

          <View style={styles.field}>
            <Text style={[styles.label, { color: theme.textMuted }]}>
              Phone
            </Text>
            <View style={styles.phoneRow}>
              <Pressable
                style={[
                  [styles.countryPill, { borderColor: theme.border }],
                  { backgroundColor: theme.surface },
                  { backgroundColor: theme.surface },
                ]}
                onPress={() => setCountrySheetVisible(true)}
                accessibilityRole="button"
                accessibilityLabel="Country code"
              >
                <Text style={[styles.countryCode, { color: theme.text }]}>
                  {country.dialCode}
                </Text>
                <Icon
                  name="chevron.down"
                  size={10}
                  tintColor={theme.textMuted}
                />
              </Pressable>
              <TextInput
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                placeholder="Phone number"
                placeholderTextColor={theme.textSoft}
                style={[
                  [
                    styles.phoneInput,
                    { borderColor: theme.border, color: theme.text },
                  ],
                  { backgroundColor: theme.surface },
                  { backgroundColor: theme.surface },
                ]}
              />
            </View>
          </View>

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
                    style={[styles.tag, selected && styles.tagSelected]}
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
            style={styles.saveButton}
            loading={isSaving}
            disabled={!!usernameError}
            onPress={handleSave}
          />
        </View>
      </ScrollView>

      <ActionSheet
        visible={photoSheetVisible}
        onClose={() => setPhotoSheetVisible(false)}
        actions={[
          { label: 'Photo Library', onPress: handlePickFromLibrary },
          { label: 'Camera', onPress: handlePickFromCamera },
          {
            label: 'Remove',
            onPress: () => setPhotoUri(null),
            destructive: true,
          },
        ]}
      />

      <Sheet
        visible={countrySheetVisible}
        onClose={() => setCountrySheetVisible(false)}
        title="Country code"
      >
        <ScrollView style={styles.countryList}>
          {COUNTRIES.map((c) => (
            <Pressable
              key={c.iso}
              style={[styles.countryRow, { borderBottomColor: theme.border }]}
              onPress={() => {
                setCountry(c)
                setCountrySheetVisible(false)
              }}
            >
              <Text style={[styles.countryName, { color: theme.text }]}>
                {c.flag} {c.name}
              </Text>
              <Text style={[styles.countryDial, { color: theme.textMuted }]}>
                {c.dialCode}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </Sheet>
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
    backgroundColor: colors.light.primary[50],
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
