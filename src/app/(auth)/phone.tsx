import { Icon } from '@/components/ui/Icon'
import { useTheme } from '@/hooks/use-theme'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'

import { ApiError } from '@/api/client'
import { useSendOtpMutation } from '@/api/hooks/auth.hooks'
import { FlowScreen } from '@/components/flow/FlowScreen'
import { FooterNote } from '@/components/flow/FooterNote'
import { NextFab } from '@/components/flow/NextFab'
import { StepHeader } from '@/components/flow/StepHeader'
import { Input } from '@/components/ui/Input'
import { Sheet } from '@/components/ui/Sheet'
import { Text } from '@/components/ui/Text'
import { useUIStore } from '@/store/useUIStore'
import { COUNTRIES, DEFAULT_COUNTRY } from '@/constants/countries'

export default function PhoneSignUpScreen() {
  const theme = useTheme()
  const router = useRouter()
  const { mutateAsync: sendOtp, isPending: isLoading } = useSendOtpMutation()
  const showToast = useUIStore((s) => s.showToast)
  const [country, setCountry] = useState(DEFAULT_COUNTRY)
  const [number, setNumber] = useState('')
  const [pickerVisible, setPickerVisible] = useState(false)

  const handleNext = async () => {
    const phone = `${country.dialCode}${number.replace(/\D/g, '')}`
    try {
      await sendOtp({ phone })
      router.push({ pathname: '/(auth)/verify', params: { phone } })
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Could not send code. Please try again.'
      showToast(message, 'error')
    }
  }

  return (
    <FlowScreen>
      <StepHeader onBack={() => router.back()} />

      <View style={styles.container}>
        <Text style={styles.emoji}>📱</Text>
        <Text variant="h2">What&rsquo;s your number?</Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>
          We&rsquo;ll text you a code to verify. We never share this with
          anyone.
        </Text>

        <Text style={[styles.label, { color: theme.textAlt }]}>
          Phone number
          <Text style={[styles.required, { color: theme.danger }]}> *</Text>
        </Text>
        <View style={styles.row}>
          <Pressable
            style={[
              [styles.countryPill, { borderColor: theme.border }],
              { backgroundColor: theme.surface },
              { backgroundColor: theme.surface },
            ]}
            onPress={() => setPickerVisible(true)}
          >
            <Text style={styles.flag}>{country.flag}</Text>
            <Text style={[styles.countryCode, { color: theme.text }]}>
              {country.dialCode}
            </Text>
            <Icon name="chevron.down" size={12} tintColor={theme.textMuted} />
          </Pressable>
          <Input
            containerStyle={styles.numberField}
            value={number}
            onChangeText={setNumber}
            placeholder="812 345 6789"
            keyboardType="phone-pad"
          />
        </View>
      </View>

      <View style={styles.footer}>
        <FooterNote icon="lock.shield.fill">
          Your number stays private, always
        </FooterNote>
        <View style={styles.fabRow}>
          <NextFab
            onPress={handleNext}
            disabled={!number.trim()}
            loading={isLoading}
          />
        </View>
      </View>

      <Sheet
        visible={pickerVisible}
        onClose={() => setPickerVisible(false)}
        title="Choose your country"
      >
        <ScrollView
          style={styles.countryList}
          keyboardShouldPersistTaps="handled"
        >
          {COUNTRIES.map((c) => (
            <Pressable
              key={c.iso}
              style={styles.countryRow}
              onPress={() => {
                setCountry(c)
                setPickerVisible(false)
              }}
            >
              <Text style={styles.flag}>{c.flag}</Text>
              <Text style={[styles.countryName, { color: theme.text }]}>
                {c.name}
              </Text>
              <Text style={[styles.countryCode, { color: theme.text }]}>
                {c.dialCode}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </Sheet>
    </FlowScreen>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  emoji: {
    fontSize: 36,
    lineHeight: 44,
    marginBottom: 12,
  },
  subtitle: {
    marginTop: 8,
    marginBottom: 28,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  required: {},
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  countryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderRadius: 16,
  },
  flag: {
    fontSize: 18,
  },
  countryCode: {
    fontSize: 15,
    fontWeight: '600',
  },
  numberField: {
    flex: 1,
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  fabRow: {
    alignItems: 'flex-end',
    marginTop: 16,
  },
  countryList: {
    maxHeight: 420,
  },
  countryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  countryName: {
    flex: 1,
    fontSize: 15,
  },
})
