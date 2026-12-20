import { useMemo, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native'
import { TextInput } from '@/components/ui/AppText'
import { router, useLocalSearchParams } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'

import { ApiError } from '@/api/client'
import {
  useCreateBusiness,
  useMyBusinesses,
  useOfficialServices,
  useUpdateBusiness,
} from '@/api/hooks/directory.hooks'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'
import { SearchableSheet } from '@/components/ui/SearchableSheet'
import { COUNTRIES, statesFor, type Country } from '@/constants/countries'
import { colors } from '@/theme/colors'
import { useUIStore } from '@/store/useUIStore'
import type {
  BusinessInput,
  DirectoryBusiness,
  DirectoryService,
} from '@/types/directory'

const MAX_SERVICES = 9

const COUNTRY_OPTIONS = COUNTRIES.map((c) => ({
  key: c.iso,
  label: c.name,
  icon: c.flag,
}))

/** Used when the services endpoint returns nothing. Saved by name as new services. */
const FALLBACK_SERVICES = [
  'Beauty & personal care',
  'Fashion & style',
  'Food & hospitality',
  'Events',
  'Tech',
  'Creative & media',
  'Business & professional',
  'Money & property',
  'Health & wellness',
  'Travel',
  'Care & family',
  'Others',
]

const LIMITS = {
  nameMin: 2,
  nameMax: 100,
  positionMax: 100,
  cityMax: 80,
  bioMax: 2000,
  instagramMax: 30,
} as const

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const INSTAGRAM_PATTERN = /^[A-Za-z0-9._]+$/
const WHATSAPP_PATTERN = /^\+?[0-9][0-9 ()-]*$/

interface FormValues {
  name: string
  position: string
  email: string
  city: string
  website: string
  bio: string
  instagram: string
  whatsapp: string
}

type FormErrors = Partial<Record<keyof FormValues, string>>

/** Validates the form. Optional fields are only checked when they have a value. */
function validateBusinessForm(values: FormValues): FormErrors {
  const errors: FormErrors = {}
  const name = values.name.trim()
  const email = values.email.trim()
  const website = values.website.trim()
  const instagram = values.instagram.trim().replace(/^@/, '')
  const whatsapp = values.whatsapp.trim()

  if (name.length < LIMITS.nameMin) {
    errors.name = `Enter at least ${LIMITS.nameMin} characters.`
  } else if (name.length > LIMITS.nameMax) {
    errors.name = `Keep it under ${LIMITS.nameMax} characters.`
  }

  if (values.position.trim().length > LIMITS.positionMax) {
    errors.position = `Keep it under ${LIMITS.positionMax} characters.`
  }

  if (email && !EMAIL_PATTERN.test(email)) {
    errors.email = 'Enter a valid email, like name@business.com.'
  }

  if (values.city.trim().length > LIMITS.cityMax) {
    errors.city = `Keep it under ${LIMITS.cityMax} characters.`
  }

  if (website) {
    let valid = false
    try {
      const url = new URL(
        /^https?:\/\//i.test(website) ? website : `https://${website}`,
      )
      valid = url.hostname.includes('.')
    } catch {
      valid = false
    }
    if (!valid)
      errors.website = 'Enter a web address, like https://yoursite.com.'
  }

  if (values.bio.trim().length > LIMITS.bioMax) {
    errors.bio = `Keep your bio under ${LIMITS.bioMax} characters.`
  }

  if (instagram) {
    if (instagram.length > LIMITS.instagramMax) {
      errors.instagram = `Keep it under ${LIMITS.instagramMax} characters.`
    } else if (!INSTAGRAM_PATTERN.test(instagram)) {
      errors.instagram = 'Use letters, numbers, dots or underscores only.'
    }
  }

  if (whatsapp) {
    const digits = whatsapp.replace(/\D/g, '')
    if (
      !WHATSAPP_PATTERN.test(whatsapp) ||
      digits.length < 7 ||
      digits.length > 15
    ) {
      errors.whatsapp =
        'Enter a valid number with country code, like +234 800 000 0000.'
    }
  }

  return errors
}

interface FieldProps {
  label: string
  value: string
  onChangeText: (v: string) => void
  onBlur: () => void
  error?: string
  hint?: string
  placeholder?: string
  multiline?: boolean
  keyboardType?: 'default' | 'email-address' | 'url' | 'phone-pad'
  maxLength?: number
  showCounter?: boolean
}

function Field({
  label,
  value,
  onChangeText,
  onBlur,
  error,
  hint,
  placeholder,
  multiline,
  keyboardType = 'default',
  maxLength,
  showCounter,
}: FieldProps) {
  const theme = useTheme()
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onBlur={onBlur}
        placeholder={placeholder}
        placeholderTextColor={theme.textSoft}
        multiline={multiline}
        keyboardType={keyboardType}
        maxLength={maxLength}
        autoCapitalize={keyboardType === 'default' ? 'sentences' : 'none'}
        autoCorrect={false}
        accessibilityLabel={label}
        style={[
          styles.input,
          multiline && styles.inputMultiline,
          {
            backgroundColor: theme.surface,
            borderColor: error ? colors.light.semantic.error : theme.border,
            color: theme.text,
          },
        ]}
      />
      {error ? (
        <Text style={[styles.hint, { color: colors.light.semantic.error }]}>
          {error}
        </Text>
      ) : hint ? (
        <Text style={[styles.hint, { color: theme.textSoft }]}>{hint}</Text>
      ) : null}
      {showCounter && maxLength !== undefined && (
        <Text style={[styles.counter, { color: theme.textSoft }]}>
          {value.length}/{maxLength}
        </Text>
      )}
    </View>
  )
}

function PrefixField({
  label,
  prefix,
  value,
  onChangeText,
  onBlur,
  error,
  placeholder,
  maxLength,
}: {
  label: string
  prefix: string
  value: string
  onChangeText: (v: string) => void
  onBlur: () => void
  error?: string
  placeholder?: string
  maxLength?: number
}) {
  const theme = useTheme()
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
      <View style={styles.prefixRow}>
        <View
          style={[
            styles.prefixBox,
            { backgroundColor: theme.bgAlt, borderColor: theme.border },
          ]}
        >
          <Text style={{ color: theme.textMuted, fontSize: 14 }}>{prefix}</Text>
        </View>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          onBlur={onBlur}
          placeholder={placeholder}
          placeholderTextColor={theme.textSoft}
          maxLength={maxLength}
          autoCapitalize="none"
          autoCorrect={false}
          accessibilityLabel={label}
          style={[
            styles.input,
            styles.prefixInput,
            {
              backgroundColor: theme.surface,
              borderColor: error ? colors.light.semantic.error : theme.border,
              color: theme.text,
            },
          ]}
        />
      </View>
      {error ? (
        <Text style={[styles.hint, { color: colors.light.semantic.error }]}>
          {error}
        </Text>
      ) : null}
    </View>
  )
}

function SelectField({
  label,
  value,
  placeholder,
  onPress,
  error,
  icon,
}: {
  label: string
  value: string
  placeholder: string
  onPress: () => void
  error?: string
  icon?: string
}) {
  const theme = useTheme()
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={[
          styles.input,
          styles.select,
          {
            backgroundColor: theme.surface,
            borderColor: error ? colors.light.semantic.error : theme.border,
          },
        ]}
      >
        {icon ? <Text style={styles.flag}>{icon}</Text> : null}
        <Text
          style={[
            styles.selectText,
            { color: value ? theme.text : theme.textSoft },
          ]}
          numberOfLines={1}
        >
          {value || placeholder}
        </Text>
        <Icon name="chevron.down" size={12} tintColor={theme.textMuted} />
      </Pressable>
      {error ? (
        <Text style={[styles.hint, { color: colors.light.semantic.error }]}>
          {error}
        </Text>
      ) : null}
    </View>
  )
}

export default function BusinessFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const editing = !!id
  const { data: businesses = [], isPending } = useMyBusinesses()
  const existing = useMemo(
    () => (editing ? businesses.find((b) => b.id === id) : undefined),
    [editing, businesses, id],
  )

  // Wait for the saved business before mounting, so the fields start filled in.
  if (editing && isPending) return null
  return (
    <BusinessForm key={existing?.id ?? 'new'} id={id} existing={existing} />
  )
}

function BusinessForm({
  id,
  existing,
}: {
  id?: string
  existing?: DirectoryBusiness
}) {
  const theme = useTheme()
  const editing = !!id
  const showToast = useUIStore((s) => s.showToast)
  const { data: apiServices = [] } = useOfficialServices()
  const services = useMemo<DirectoryService[]>(
    () =>
      apiServices.length > 0
        ? apiServices
        : FALLBACK_SERVICES.map((name) => ({ id: '', name })),
    [apiServices],
  )
  const createMutation = useCreateBusiness()
  const updateMutation = useUpdateBusiness()

  const [values, setValues] = useState<FormValues>({
    name: existing?.name ?? '',
    position: existing?.ownerRole ?? '',
    email: existing?.email ?? '',
    city: existing?.city ?? '',
    website: existing?.websiteUrl ?? '',
    bio: existing?.description ?? '',
    instagram: existing?.instagram ?? '',
    whatsapp: existing?.whatsapp ?? '',
  })
  const [showOnProfile, setShowOnProfile] = useState(
    existing?.showOnProfile ?? true,
  )
  // Selected services are tracked by name, so fallback and API services share one list.
  const [selectedServices, setSelectedServices] = useState<string[]>(
    (existing?.services ?? []).map((s) => s.name),
  )
  const [country, setCountry] = useState<Country | undefined>(() =>
    COUNTRIES.find((c) => c.name === existing?.country),
  )
  const [sheet, setSheet] = useState<'country' | 'state' | null>(null)
  const states = country ? statesFor(country.iso) : []
  const needsState = states.length > 0

  const [touched, setTouched] = useState<
    Partial<Record<keyof FormValues, boolean>>
  >({})
  const [submitted, setSubmitted] = useState(false)

  const errors = useMemo(() => validateBusinessForm(values), [values])
  const shownError = (key: keyof FormValues) =>
    submitted || touched[key] ? errors[key] : undefined

  const setField = (key: keyof FormValues) => (text: string) =>
    setValues((prev) => ({ ...prev, [key]: text }))
  const touch = (key: keyof FormValues) => () =>
    setTouched((prev) => ({ ...prev, [key]: true }))

  const toggleService = (name: string) =>
    setSelectedServices((list) =>
      list.includes(name)
        ? list.filter((x) => x !== name)
        : list.length >= MAX_SERVICES
          ? list
          : [...list, name],
    )

  const saving = createMutation.isPending || updateMutation.isPending

  const selectCountry = (c: Country) => {
    if (c.iso !== country?.iso) setField('city')('')
    setCountry(c)
  }

  const save = async () => {
    if (saving) return
    setSubmitted(true)
    if (Object.keys(errors).length > 0) {
      showToast('Check the highlighted fields.', 'error')
      return
    }
    const input: BusinessInput = {
      name: values.name.trim(),
      ownerRole: values.position.trim() || undefined,
      email: values.email.trim() || undefined,
      city: values.city.trim() || undefined,
      country: country?.name,
      websiteUrl: values.website.trim() || undefined,
      description: values.bio.trim() || undefined,
      instagram: values.instagram.trim().replace(/^@/, '') || undefined,
      whatsapp: values.whatsapp.trim() || undefined,
      showOnProfile,
      serviceIds: services
        .filter((svc) => svc.id && selectedServices.includes(svc.name))
        .map((svc) => svc.id),
      newServices: selectedServices.filter(
        (name) => !apiServices.some((svc) => svc.name === name),
      ),
    }
    try {
      if (editing && id) {
        await updateMutation.mutateAsync({ id, input })
        showToast('Business updated.', 'success')
      } else {
        await createMutation.mutateAsync(input)
        showToast('Business added.', 'success')
      }
      router.back()
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : 'Could not save your business.',
        'error',
      )
    }
  }

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.bgAlt }]}
      edges={['top', 'bottom']}
    >
      <View style={styles.header}>
        <Pressable
          style={[styles.roundButton, { backgroundColor: theme.surface }]}
          onPress={() => router.back()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Icon name="chevron.left" size={16} tintColor={theme.text} />
        </Pressable>
        <Text variant="h3">Business Profile</Text>
        <View style={styles.roundButton} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Field
          label="Business name"
          value={values.name}
          onChangeText={setField('name')}
          onBlur={touch('name')}
          error={shownError('name')}
          placeholder="What is your business name"
        />
        <Field
          label="Position"
          value={values.position}
          onChangeText={setField('position')}
          onBlur={touch('position')}
          error={shownError('position')}
          placeholder="What do you do there?"
        />
        <Field
          label="Business Email"
          value={values.email}
          onChangeText={setField('email')}
          onBlur={touch('email')}
          error={shownError('email')}
          placeholder="name@business.com"
          keyboardType="email-address"
        />

        <SelectField
          label="Location"
          value={
            country
              ? [values.city, country.name].filter(Boolean).join(', ')
              : ''
          }
          placeholder="Select your country"
          icon={country?.flag}
          onPress={() => setSheet('country')}
        />
        {needsState && (
          <SelectField
            label={country?.name === 'Nigeria' ? 'State' : 'Region'}
            value={values.city}
            placeholder={`Select your ${country?.name === 'Nigeria' ? 'state' : 'region'}`}
            onPress={() => setSheet('state')}
            error={shownError('city')}
          />
        )}
        {!needsState && country && (
          <Field
            label="City"
            value={values.city}
            onChangeText={setField('city')}
            onBlur={touch('city')}
            error={shownError('city')}
            placeholder="City"
          />
        )}

        <Field
          label="Website"
          value={values.website}
          onChangeText={setField('website')}
          onBlur={touch('website')}
          error={shownError('website')}
          placeholder="amarajohnson.co"
          keyboardType="url"
        />
        <Field
          label="Bio"
          value={values.bio}
          onChangeText={setField('bio')}
          onBlur={touch('bio')}
          error={shownError('bio')}
          placeholder="Write what you do in one line"
          multiline
          maxLength={LIMITS.bioMax}
          showCounter
        />

        <View style={[styles.card, { backgroundColor: theme.surface }]}>
          <Text variant="h3">Services</Text>
          <View style={styles.chips}>
            {services.map((service) => {
              const on = selectedServices.includes(service.name)
              return (
                <Pressable
                  key={service.id || service.name}
                  onPress={() => toggleService(service.name)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: on
                        ? colors.light.primary[500]
                        : theme.bgAlt,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: on ? '#FFFFFF' : theme.textAlt,
                      fontWeight: '600',
                    }}
                  >
                    {service.name}
                  </Text>
                </Pressable>
              )
            })}
          </View>
        </View>

        <View
          style={[styles.card, styles.row, { backgroundColor: theme.surface }]}
        >
          <Icon name="bell.fill" size={18} tintColor={theme.textMuted} />
          <View style={styles.flex}>
            <Text style={{ color: theme.text, fontWeight: '600' }}>
              Show on Profile
            </Text>
            <Text style={{ color: theme.textMuted, fontSize: 13 }}>
              Let friends see your business
            </Text>
          </View>
          <Switch
            value={showOnProfile}
            onValueChange={setShowOnProfile}
            trackColor={{
              true: colors.light.primary[500],
              false: theme.border,
            }}
          />
        </View>

        <PrefixField
          label="Instagram"
          prefix="instagram.com/"
          value={values.instagram}
          onChangeText={setField('instagram')}
          onBlur={touch('instagram')}
          error={shownError('instagram')}
          placeholder="username"
          maxLength={LIMITS.instagramMax}
        />
        <Field
          label="WhatsApp"
          value={values.whatsapp}
          onChangeText={setField('whatsapp')}
          onBlur={touch('whatsapp')}
          error={shownError('whatsapp')}
          placeholder="+234 800 000 0000"
          keyboardType="phone-pad"
        />

        <Button
          title={editing ? 'Save changes' : 'Save business'}
          onPress={save}
          loading={saving}
          style={[styles.save, { backgroundColor: colors.light.primary[500] }]}
        />
      </ScrollView>

      <SearchableSheet
        visible={sheet === 'country'}
        title="Choose your country"
        searchPlaceholder="Search countries"
        onClose={() => setSheet(null)}
        selectedKey={country?.iso}
        options={COUNTRY_OPTIONS}
        onSelect={(iso) => {
          const c = COUNTRIES.find((x) => x.iso === iso)
          if (c) selectCountry(c)
        }}
      />
      <SearchableSheet
        visible={sheet === 'state'}
        title={
          country?.name === 'Nigeria'
            ? 'Choose your state'
            : 'Choose your region'
        }
        searchPlaceholder="Search"
        onClose={() => setSheet(null)}
        selectedKey={values.city}
        options={states.map((st) => ({ key: st, label: st }))}
        onSelect={(st) => setField('city')(st)}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  roundButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { paddingHorizontal: 20, paddingBottom: 40, gap: 14 },
  section: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginTop: 6,
  },
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: '600' },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  inputMultiline: { minHeight: 110, textAlignVertical: 'top' },
  hint: { fontSize: 12 },
  counter: { alignSelf: 'flex-end', fontSize: 12 },
  card: { borderRadius: 16, padding: 16, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flag: { fontSize: 18 },
  select: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  selectText: { flex: 1, fontSize: 15 },
  sheetList: { maxHeight: 480 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  optionText: { flex: 1, fontSize: 15 },
  flex: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  save: { marginTop: 8 },
  prefixRow: { flexDirection: 'row', gap: 8 },
  prefixBox: {
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 12,
  },
  prefixInput: { flex: 1 },
})
