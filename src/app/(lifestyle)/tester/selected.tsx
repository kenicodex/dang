import { useTheme } from '@/hooks/use-theme'
import { useRouter, useLocalSearchParams } from 'expo-router'
import { StyleSheet } from 'react-native'

import { Text } from '@/components/ui/Text'
import { OutcomeScreen, InfoCard, InfoCardRow } from '@/components/commerce'
import { useMemberDrops } from '@/api/hooks/perks.hooks'

export default function TesterSelectedScreen() {
  const theme = useTheme()
  const router = useRouter()
  const { dropId } = useLocalSearchParams<{ dropId?: string }>()
  const drops = useMemberDrops()
  const dropTitle = drops.data?.find((d) => d.id === dropId)?.title ?? ''

  return (
    <OutcomeScreen
      topEmojis="✨ 💜 🎉"
      icon="🎉"
      title="You've been selected!"
      description={
        <>
          You&rsquo;re testing{' '}
          <Text style={[styles.dropName, { color: theme.text }]}>
            {dropTitle}
          </Text>
          . It&rsquo;s on its way — we&rsquo;ll let you know the moment it
          ships.
        </>
      }
      ctaLabel="Got it"
      onPressCta={() => router.replace('/(tabs)/home/lifestyle')}
    >
      <InfoCard heading="What happens next">
        <InfoCardRow icon="📦" title="Product ships to your address" />
        <InfoCardRow icon="💬" title="Share feedback here after 2 weeks" />
      </InfoCard>
    </OutcomeScreen>
  )
}

const styles = StyleSheet.create({
  dropName: {
    fontWeight: '700',
  },
})
