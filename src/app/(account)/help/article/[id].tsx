import { router, useLocalSearchParams } from 'expo-router'
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useHelpArticle, useVoteHelpArticle } from '@/api/hooks/help.hooks'
import { BackButton } from '@/components/ui/BackButton'
import { Button } from '@/components/ui/Button'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'
import { useUIStore } from '@/store/useUIStore'
import { colors } from '@/theme/colors'

export default function HelpArticleScreen() {
  const theme = useTheme()
  const { id } = useLocalSearchParams<{ id: string }>()
  const articleQuery = useHelpArticle(id)
  const vote = useVoteHelpArticle()
  const showToast = useUIStore((s) => s.showToast)
  const article = articleQuery.data

  const handleVote = (helpful: boolean) => {
    vote.mutate(
      { id, helpful },
      {
        onSuccess: () => showToast('Thanks for your feedback', 'success'),
        onError: () =>
          showToast('Could not save your feedback. Please try again.', 'error'),
      },
    )
  }

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.bgAlt }]}
      edges={['top']}
    >
      <View style={styles.header}>
        <BackButton />
        <Text variant="h3" style={styles.headerTitle}>
          Help article
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      {articleQuery.isPending ? (
        <ActivityIndicator
          style={styles.status}
          color={colors.light.primary[500]}
        />
      ) : !article ? (
        <Text style={[styles.status, { color: theme.textMuted }]}>
          {articleQuery.isError
            ? 'Could not load this article. Try again later.'
            : 'This article is no longer available.'}
        </Text>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <Text style={[styles.question, { color: theme.text }]}>
            {article.question}
          </Text>
          <Text style={[styles.answer, { color: theme.textAlt }]}>
            {article.answer}
          </Text>

          <View
            style={[styles.feedbackCard, { backgroundColor: theme.surface }]}
          >
            <Text style={[styles.feedbackTitle, { color: theme.text }]}>
              Was this helpful?
            </Text>
            <View style={styles.feedbackRow}>
              <Button
                title="Yes"
                variant="outline"
                size="sm"
                disabled={vote.isPending}
                onPress={() => handleVote(true)}
                style={styles.feedbackButton}
              />
              <Button
                title="No"
                variant="outline"
                size="sm"
                disabled={vote.isPending}
                onPress={() => handleVote(false)}
                style={styles.feedbackButton}
              />
            </View>
          </View>

          <Pressable
            style={[
              styles.contactCard,
              { backgroundColor: colors.light.primary[500] },
            ]}
            onPress={() => router.push('/(account)/help/contact')}
          >
            <Text style={styles.contactText}>
              Still need help? Contact support
            </Text>
          </Pressable>
        </ScrollView>
      )}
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
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  headerTitle: {
    flex: 1,
    fontSize: 17,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 40,
  },
  status: {
    marginTop: 40,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  content: {
    padding: 20,
    gap: 16,
    paddingBottom: 40,
  },
  question: {
    fontSize: 18,
    fontWeight: '800',
  },
  answer: {
    fontSize: 15,
    lineHeight: 22,
  },
  feedbackCard: {
    borderRadius: 18,
    padding: 16,
    gap: 12,
  },
  feedbackTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  feedbackRow: {
    flexDirection: 'row',
    gap: 12,
  },
  feedbackButton: {
    flex: 1,
  },
  contactCard: {
    borderRadius: 18,
    padding: 16,
    alignItems: 'center',
  },
  contactText: {
    color: colors.light.neutral.white,
    fontWeight: '700',
  },
})
