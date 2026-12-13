import { useState } from 'react'
import { useTheme } from '@/hooks/use-theme'
import { Pressable, StyleSheet, View } from 'react-native'
import { Icon } from '@/components/ui/Icon'

import { Text } from '@/components/ui/Text'
import type { FAQItem } from '@/types/support'

interface FAQAccordionItemProps {
  faq: FAQItem
  defaultOpen?: boolean
}

export function FAQAccordionItem({ faq, defaultOpen }: FAQAccordionItemProps) {
  const theme = useTheme()
  const [isOpen, setIsOpen] = useState(!!defaultOpen)

  return (
    <Pressable
      style={[
        styles.card,
        { backgroundColor: theme.surface },
        { backgroundColor: theme.surface },
      ]}
      onPress={() => setIsOpen((v) => !v)}
    >
      <View style={styles.row}>
        <Text style={[styles.question, { color: theme.text }]}>
          {faq.question}
        </Text>
        <Icon
          name={isOpen ? 'minus' : 'plus'}
          size={16}
          tintColor={theme.text}
        />
      </View>
      {isOpen && (
        <Text style={[styles.answer, { color: theme.textMuted }]}>
          {faq.answer}
        </Text>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    padding: 18,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  question: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
  },
  answer: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 10,
  },
})
