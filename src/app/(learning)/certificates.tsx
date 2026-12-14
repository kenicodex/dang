import { FlashList } from '@shopify/flash-list'
import { router } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useCertificates } from '@/api/hooks'
import { LoadingState } from '@/components/ui/ContentState'
import { Icon } from '@/components/ui/Icon'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'

/** Certificates I have earned, from GET /learning/certificates/me. */
export default function CertificatesScreen() {
  const theme = useTheme()
  const certificatesQuery = useCertificates()
  const certificates = certificatesQuery.data ?? []

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.bgAlt }]}
      edges={['top']}
    >
      <View style={styles.navRow}>
        <Pressable
          style={[styles.iconButton, { backgroundColor: theme.surface }]}
          onPress={() => router.back()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Icon name="chevron.left" size={18} tintColor={theme.text} />
        </Pressable>
        <Text variant="h3">My certificates</Text>
        <View style={styles.spacer} />
      </View>

      {certificatesQuery.isPending ? (
        <View style={styles.loading}>
          <LoadingState variant="list" count={3} />
        </View>
      ) : (
        <FlashList
          data={certificates}
          keyExtractor={(cert) => cert.id}
          renderItem={({ item: cert }) => (
            <Pressable
              style={[styles.row, { backgroundColor: theme.surface }]}
              accessibilityRole="button"
              onPress={() => router.push(`/(learning)/certificate/${cert.id}`)}
            >
              <View style={styles.rowText}>
                <Text variant="label">
                  {cert.courseTitle ?? 'Course certificate'}
                </Text>
                {!!cert.issuedAt && (
                  <Text style={{ color: theme.textMuted, fontSize: 13 }}>
                    Issued {new Date(cert.issuedAt).toLocaleDateString()}
                  </Text>
                )}
              </View>
              <Icon
                name="chevron.right"
                size={14}
                tintColor={theme.textMuted}
              />
            </Pressable>
          )}
          contentContainerStyle={styles.content}
          ListEmptyComponent={
            <Text style={[styles.empty, { color: theme.textMuted }]}>
              Certificates you earn will appear here.
            </Text>
          }
        />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spacer: {
    width: 36,
    height: 36,
  },
  loading: {
    paddingHorizontal: 20,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  rowText: {
    flex: 1,
    gap: 4,
  },
  empty: {
    textAlign: 'center',
    marginTop: 40,
  },
})
