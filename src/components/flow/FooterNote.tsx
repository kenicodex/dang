import { useTheme } from '@/hooks/use-theme'
import { Icon } from '@/components/ui/Icon'
import type { SymbolViewProps } from 'expo-symbols'
import { StyleSheet, View } from 'react-native'

import { Text } from '@/components/ui/Text'

interface FooterNoteProps {
  icon: SymbolViewProps['name']
  children: string
}

export function FooterNote({ icon, children }: FooterNoteProps) {
  const theme = useTheme()
  return (
    <View style={styles.row}>
      <Icon name={icon} size={14} tintColor={theme.textSoft} />
      <Text style={[styles.text, { color: theme.textSoft }]}>{children}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  text: {
    fontSize: 13,
  },
})
