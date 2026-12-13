import { useTheme } from '@/hooks/use-theme'
import React from 'react'
import { View, StyleSheet } from 'react-native'

import { Text } from '@/components/ui/Text'
import type { ContentBlock } from './courseDetail.data'

interface ContentBlocksProps {
  blocks: ContentBlock[]
}

export function ContentBlocks({ blocks }: ContentBlocksProps) {
  const theme = useTheme()
  return (
    <View style={styles.container}>
      {blocks.map((block, i) => {
        switch (block.type) {
          case 'heading':
            return (
              <Text key={i} style={[styles.heading, { color: theme.text }]}>
                {block.text}
              </Text>
            )
          case 'bold':
            return (
              <Text key={i} style={[styles.bold, { color: theme.text }]}>
                {block.text}
              </Text>
            )
          case 'list':
            return (
              <View key={i} style={styles.list}>
                {block.items.map((item) => (
                  <View key={item} style={styles.listRow}>
                    <Text style={[styles.bullet, { color: theme.textAlt }]}>
                      •
                    </Text>
                    <Text style={[styles.listText, { color: theme.textAlt }]}>
                      {item}
                    </Text>
                  </View>
                ))}
              </View>
            )
          case 'paragraph':
          default:
            return (
              <Text
                key={i}
                style={[styles.paragraph, { color: theme.textAlt }]}
              >
                {block.text}
              </Text>
            )
        }
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  heading: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 4,
  },
  bold: {
    fontSize: 14,
    fontWeight: '700',
  },
  paragraph: {
    fontSize: 14,
    lineHeight: 21,
  },
  list: {
    gap: 6,
  },
  listRow: {
    flexDirection: 'row',
    gap: 8,
  },
  bullet: {
    fontSize: 14,
  },
  listText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
})
