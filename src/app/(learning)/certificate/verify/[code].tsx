import { router, useLocalSearchParams } from 'expo-router'
import { StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useVerifyCertificate } from '@/api/hooks'
import { ApiError } from '@/api/client'
import { Button } from '@/components/ui/Button'
import { LoadingState } from '@/components/ui/ContentState'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'

/** Public check of a certificate's QR code. Needs no sign-in. */
export default function VerifyCertificateScreen() {
  const theme = useTheme()
  const { code } = useLocalSearchParams<{ code: string }>()
  const verifyQuery = useVerifyCertificate(code)
  const valid = verifyQuery.data?.valid === true

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.bg }]}>
      <View style={styles.body}>
        {verifyQuery.isPending ? (
          <LoadingState variant="list" count={1} />
        ) : verifyQuery.isError ? (
          <>
            <Text variant="h3" style={styles.center}>
              Couldn&apos;t check this certificate
            </Text>
            <Text style={[styles.message, { color: theme.textMuted }]}>
              {verifyQuery.error instanceof ApiError
                ? verifyQuery.error.message
                : 'Check your connection and try again.'}
            </Text>
          </>
        ) : (
          <>
            <Text variant="h3" style={styles.center}>
              {valid ? 'Valid certificate' : 'Certificate not recognised'}
            </Text>
            <Text style={[styles.message, { color: theme.textMuted }]}>
              {valid
                ? 'This certificate was issued by DANG.'
                : 'We could not find a certificate with this code.'}
            </Text>
          </>
        )}
        <Button title="Close" onPress={() => router.back()} />
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  body: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    gap: 12,
  },
  center: {
    textAlign: 'center',
  },
  message: {
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
})
