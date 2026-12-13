import { useState } from 'react'
import { useTheme } from '@/hooks/use-theme'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Icon } from '@/components/ui/Icon'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'

import { Text } from '@/components/ui/Text'
import { Sheet } from '@/components/ui/Sheet'
import { FlowScreen } from '@/components/flow/FlowScreen'
import { StepHeader } from '@/components/flow/StepHeader'
import { NextFab } from '@/components/flow/NextFab'
import { FooterNote } from '@/components/flow/FooterNote'
import { COUNTRIES, statesFor, type Country } from '@/constants/countries'
import { colors } from '@/theme/colors'

/** Country first, then the state or region for that country. */
export default function LocationStepScreen() {
  const theme = useTheme()
  const router = useRouter()
  const params = useLocalSearchParams<{
    firstName?: string
    lastName?: string
    handle?: string
    email?: string
    password?: string
    phone?: string
  }>()
  const [country, setCountry] = useState<Country | null>(null)
  const [state, setState] = useState('')
  const [countrySheet, setCountrySheet] = useState(false)
  const [stateSheet, setStateSheet] = useState(false)

  const states = country ? statesFor(country.iso) : []
  // Countries without state data skip the state step.
  const needsState = states.length > 0
  const canSubmit = !!country && (!needsState || !!state)

  const goNext = () =>
    router.push({
      pathname: '/(onboarding)/field',
      params: {
        ...params,
        country: country?.name,
        city: needsState ? state : undefined,
      },
    })

  return (
    <FlowScreen>
      <StepHeader onBack={() => router.back()} progress={3 / 5} />

      <View style={styles.container}>
        <Text style={styles.emoji}>📍</Text>
        <Text variant="h2">Where are you based?</Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>
          We&rsquo;ll connect you with sisters near you. Your exact location is
          never shared.
        </Text>

        <Text style={[styles.label, { color: theme.textMuted }]}>Country</Text>
        <Pressable
          style={[
            [styles.selector, { borderColor: theme.border }],
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
          onPress={() => setCountrySheet(true)}
        >
          <Text style={styles.flag}>{country?.flag ?? '🌍'}</Text>
          <Text
            style={[
              [styles.selectorText, { color: theme.text }],
              !country && [
                styles.selectorPlaceholder,
                { color: theme.textSoft },
              ],
            ]}
          >
            {country?.name ?? 'Select your country'}
          </Text>
          <Icon name="chevron.down" size={12} tintColor={theme.textMuted} />
        </Pressable>

        {needsState && (
          <>
            <Text
              style={[
                [styles.label, { color: theme.textMuted }],
                styles.stateLabel,
              ]}
            >
              {country?.name === 'Nigeria' ? 'State' : 'Region'}
            </Text>
            <Pressable
              style={[
                [styles.selector, { borderColor: theme.border }],
                { backgroundColor: theme.surface },
                { backgroundColor: theme.surface },
              ]}
              onPress={() => setStateSheet(true)}
            >
              <Icon
                name="magnifyingglass"
                size={16}
                tintColor={theme.textSoft}
              />
              <Text
                style={[
                  [styles.selectorText, { color: theme.text }],
                  !state && [
                    styles.selectorPlaceholder,
                    { color: theme.textSoft },
                  ],
                ]}
              >
                {state || 'Select your state'}
              </Text>
              <Icon name="chevron.down" size={12} tintColor={theme.textMuted} />
            </Pressable>
          </>
        )}
      </View>

      <View style={styles.footer}>
        <FooterNote icon="lock.shield.fill">
          Only your country and state are shown, never your address
        </FooterNote>
        <View style={styles.fabRow}>
          <NextFab onPress={goNext} disabled={!canSubmit} />
        </View>
      </View>

      <Sheet
        visible={countrySheet}
        onClose={() => setCountrySheet(false)}
        title="Choose your country"
      >
        <ScrollView style={styles.list} keyboardShouldPersistTaps="handled">
          {COUNTRIES.map((c) => (
            <Pressable
              key={c.iso}
              style={[styles.row, { borderBottomColor: theme.border }]}
              onPress={() => {
                if (country?.iso !== c.iso) setState('')
                setCountry(c)
                setCountrySheet(false)
              }}
            >
              <Text style={styles.flag}>{c.flag}</Text>
              <Text style={[styles.rowText, { color: theme.text }]}>
                {c.name}
              </Text>
              {country?.iso === c.iso && (
                <Icon
                  name="checkmark"
                  size={16}
                  weight="bold"
                  tintColor={colors.light.primary[500]}
                />
              )}
            </Pressable>
          ))}
        </ScrollView>
      </Sheet>

      <Sheet
        visible={stateSheet}
        onClose={() => setStateSheet(false)}
        title="Choose your state"
      >
        <ScrollView style={styles.list} keyboardShouldPersistTaps="handled">
          {states.map((s) => (
            <Pressable
              key={s}
              style={[styles.row, { borderBottomColor: theme.border }]}
              onPress={() => {
                setState(s)
                setStateSheet(false)
              }}
            >
              <Text style={[styles.rowText, { color: theme.text }]}>{s}</Text>
              {state === s && (
                <Icon
                  name="checkmark"
                  size={16}
                  weight="bold"
                  tintColor={colors.light.primary[500]}
                />
              )}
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
    paddingTop: 24,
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
    marginBottom: 6,
  },
  stateLabel: {
    marginTop: 20,
  },
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 999,
    borderWidth: 1.5,
  },
  flag: {
    fontSize: 18,
  },
  selectorText: {
    flex: 1,
    fontSize: 15,
  },
  selectorPlaceholder: {},
  list: {
    maxHeight: 420,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  rowText: {
    flex: 1,
    fontSize: 15,
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  fabRow: {
    alignItems: 'flex-end',
    marginTop: 16,
  },
})
