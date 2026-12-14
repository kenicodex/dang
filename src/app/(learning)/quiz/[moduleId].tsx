import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useQuiz, useSubmitQuizAttempt } from '@/api/hooks'
import type { QuizAttemptResult } from '@/api/services/learning.service'
import { ApiError } from '@/api/client'
import { Button } from '@/components/ui/Button'
import { LoadingState } from '@/components/ui/ContentState'
import { Icon } from '@/components/ui/Icon'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/hooks/use-theme'
import { useUIStore } from '@/store/useUIStore'

/** A module's quiz. Answers are picked per question and submitted as option indexes. */
export default function ModuleQuizScreen() {
  const theme = useTheme()
  const { moduleId } = useLocalSearchParams<{ moduleId: string }>()
  const quizQuery = useQuiz(moduleId)
  const submit = useSubmitQuizAttempt()
  const showToast = useUIStore((s) => s.showToast)
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [result, setResult] = useState<QuizAttemptResult | null>(null)

  const quiz = quizQuery.data
  const questions = quiz?.questions ?? []
  const allAnswered =
    questions.length > 0 && questions.every((q) => answers[q.id] !== undefined)

  const onSubmit = () => {
    const ordered = questions.map((q) => answers[q.id])
    submit.mutate(
      { moduleId, answers: ordered },
      {
        onSuccess: (attempt) => setResult(attempt),
        onError: (e) =>
          showToast(
            e instanceof ApiError ? e.message : "Couldn't submit your quiz.",
            'error',
          ),
      },
    )
  }

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.bgAlt }]}
      edges={['top', 'bottom']}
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
        <Text variant="h3">{quiz?.title ?? 'Module quiz'}</Text>
        <View style={styles.spacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {quizQuery.isPending ? (
          <LoadingState variant="list" count={2} />
        ) : quizQuery.isError ? (
          <Text style={[styles.message, { color: theme.textMuted }]}>
            Couldn&apos;t load this quiz.
          </Text>
        ) : result ? (
          <View style={[styles.card, { backgroundColor: theme.surface }]}>
            <Text variant="h3">
              {result.passed ? 'You passed' : 'Not passed this time'}
            </Text>
            {typeof result.score === 'number' && (
              <Text style={{ color: theme.textMuted }}>
                Score: {result.score}
              </Text>
            )}
            <Button title="Done" onPress={() => router.back()} />
          </View>
        ) : questions.length === 0 ? (
          <Text style={[styles.message, { color: theme.textMuted }]}>
            This module has no quiz yet.
          </Text>
        ) : (
          <>
            {questions.map((question, qi) => (
              <View
                key={question.id}
                style={[styles.card, { backgroundColor: theme.surface }]}
              >
                <Text variant="label">
                  {qi + 1}. {question.prompt}
                </Text>
                {question.options.map((option, oi) => {
                  const selected = answers[question.id] === oi
                  return (
                    <Pressable
                      key={`${question.id}-${oi}`}
                      style={[
                        styles.option,
                        {
                          borderColor: selected ? theme.text : theme.border,
                        },
                      ]}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      onPress={() =>
                        setAnswers((prev) => ({ ...prev, [question.id]: oi }))
                      }
                    >
                      <Text>{option}</Text>
                    </Pressable>
                  )
                })}
              </View>
            ))}
            <Button
              title={submit.isPending ? 'Submitting…' : 'Submit quiz'}
              onPress={onSubmit}
              disabled={!allAnswered || submit.isPending}
              loading={submit.isPending}
            />
          </>
        )}
      </ScrollView>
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
  content: {
    padding: 20,
    gap: 14,
  },
  card: {
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },
  option: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  message: {
    textAlign: 'center',
    fontSize: 14,
  },
})
