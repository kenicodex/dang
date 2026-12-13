import { useEffect, useState } from 'react'
import { useTheme } from '@/hooks/use-theme'
import { Linking, Pressable, StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'
import { router } from 'expo-router'
import * as Updates from 'expo-updates'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Text } from '@/components/ui/Text'
import {
  currentAppVersion,
  findAppUpdate,
  type UpdatePrompt,
} from '@/services/appUpdate'
import { colors } from '@/theme/colors'

type CheckState =
  | { status: 'checking' }
  | { status: 'error' }
  | { status: 'done'; update: UpdatePrompt | null }

export default function UpdatesScreen() {
  const theme = useTheme()
  const [state, setState] = useState<CheckState>({ status: 'checking' })
  const current = currentAppVersion()

  const loadUpdate = async () => {
    try {
      const update = await findAppUpdate()
      setState({ status: 'done', update })
    } catch {
      setState({ status: 'error' })
    }
  }

  useEffect(() => {
    let active = true
    findAppUpdate()
      .then((update) => {
        if (active) setState({ status: 'done', update })
      })
      .catch(() => {
        if (active) setState({ status: 'error' })
      })
    return () => {
      active = false
    }
  }, [])

  const retry = () => {
    setState({ status: 'checking' })
    loadUpdate()
  }

  const update = state.status === 'done' ? state.update : null

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: theme.bg },
        { backgroundColor: theme.bg },
      ]}
      edges={['top', 'bottom']}
    >
      <View style={styles.header}>
        <Pressable
          style={[
            styles.backButton,
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
          onPress={() => router.back()}
          hitSlop={8}
        >
          <Icon name="chevron.left" size={18} tintColor={theme.text} />
        </Pressable>
        <Text variant="h3">App Updates</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.body}>
        <Image
          source={require('@/assets/images/dang-logo-black.svg')}
          contentFit="contain"
          style={styles.logo}
        />

        <View
          style={[
            [styles.versionCard, { borderColor: theme.border }],
            { backgroundColor: theme.surface },
            { backgroundColor: theme.surface },
          ]}
        >
          <View style={styles.versionRow}>
            <Text style={[styles.versionLabel, { color: theme.textMuted }]}>
              Installed version
            </Text>
            <Text style={[styles.versionValue, { color: theme.text }]}>
              {current}
            </Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.versionRow}>
            <Text style={[styles.versionLabel, { color: theme.textMuted }]}>
              New version
            </Text>
            <Text style={[styles.versionValue, { color: theme.text }]}>
              {state.status === 'checking'
                ? 'Checking…'
                : state.status === 'error'
                  ? 'Unavailable'
                  : update?.kind === 'store'
                    ? update.info.latestVersion
                    : update?.kind === 'ota'
                      ? `${current} (update ready)`
                      : 'Up to date'}
            </Text>
          </View>
        </View>

        {state.status === 'error' && (
          <>
            <Text style={[styles.message, { color: theme.textMuted }]}>
              Could not check for updates. Check your connection and try again.
            </Text>
            <Button
              title="Try again"
              size="lg"
              onPress={retry}
              style={styles.action}
            />
          </>
        )}

        {state.status === 'done' && !update && (
          <Text style={[styles.message, { color: theme.textMuted }]}>
            You’re on the latest version of Dang.
          </Text>
        )}

        {update?.kind === 'store' && (
          <>
            <Text style={[styles.message, { color: theme.textMuted }]}>
              A new version of Dang is available in the App Store.
            </Text>
            <Button
              title="Update in App Store"
              size="lg"
              onPress={() => Linking.openURL(update.info.storeUrl)}
              style={styles.action}
            />
          </>
        )}

        {update?.kind === 'ota' && (
          <>
            <Text style={[styles.message, { color: theme.textMuted }]}>
              An update has been downloaded. Restart Dang to apply it.
            </Text>
            <Button
              title="Restart"
              size="lg"
              onPress={() => Updates.reloadAsync()}
              style={styles.action}
            />
          </>
        )}
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSpacer: {
    width: 36,
  },
  body: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 32,
  },
  logo: {
    width: 180,
    height: 72,
    marginBottom: 32,
  },
  versionCard: {
    alignSelf: 'stretch',
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
  },
  versionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
  },
  versionLabel: {
    fontSize: 14,
  },
  versionValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: colors.light.border,
  },
  message: {
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 24,
  },
  action: {
    alignSelf: 'stretch',
    marginTop: 20,
  },
})
