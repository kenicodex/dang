import {
  TabList,
  Tabs,
  TabSlot,
  TabTrigger,
  TabTriggerSlotProps,
} from 'expo-router/ui'
import { Image, type ImageSource } from 'expo-image'
import { Pressable, PressableProps, StyleSheet, View } from 'react-native'
import { Text } from '@/components/ui/Text'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useResolvedScheme, useTheme } from '@/hooks/use-theme'
import { radii } from '@/theme/radii'

interface TabConfig {
  name: string
  href: string
  label: string
  /** Icon in its inactive colours. */
  icon: ImageSource
  /** Same icon in the active (brand) colour. */
  activeIcon: ImageSource
}

const TABS: TabConfig[] = [
  {
    name: 'home',
    href: '/home',
    label: 'Home',
    icon: require('@/assets/icons/tabs/home.svg'),
    activeIcon: require('@/assets/icons/tabs/home-active.svg'),
  },
  {
    name: 'community',
    href: '/community',
    label: 'Spaces',
    icon: require('@/assets/icons/tabs/spaces.svg'),
    activeIcon: require('@/assets/icons/tabs/spaces-active.svg'),
  },
  {
    name: 'events',
    href: '/events',
    label: 'Events',
    icon: require('@/assets/icons/tabs/events.svg'),
    activeIcon: require('@/assets/icons/tabs/events-active.svg'),
  },
  {
    name: 'chat',
    href: '/chat',
    label: 'Chat',
    icon: require('@/assets/icons/tabs/chat.svg'),
    activeIcon: require('@/assets/icons/tabs/chat-active.svg'),
  },
]

export default function AppTabs() {
  const insets = useSafeAreaInsets()

  return (
    <Tabs style={styles.root}>
      <TabSlot />
      <TabList asChild>
        <View
          style={StyleSheet.flatten([
            styles.bar,
            {
              bottom: insets.bottom + 8,
              // A 5% white tint with a hairline edge.
              backgroundColor: 'rgba(255,255,255,0.09)',
              borderColor: 'rgba(255,255,255,0.9)',
            },
          ])}
        >
          {TABS.map((tab) => (
            <TabTrigger
              key={tab.name}
              name={tab.name}
              href={tab.href as any}
              asChild
            >
              <TabButton tab={tab} />
            </TabTrigger>
          ))}
        </View>
      </TabList>
    </Tabs>
  )
}

function TabButton({
  tab,
  isFocused,
  ...props
}: TabTriggerSlotProps & { tab: TabConfig }) {
  const theme = useTheme()
  const scheme = useResolvedScheme()
  // Inactive icons are outline-only, so in dark mode they are tinted white to stay visible.
  const inactiveTint = scheme === 'dark' ? '#FFFFFF' : undefined
  // The active tab shows a soft grey pill with brand-coloured content.
  const tint = isFocused ? theme.brand : theme.text

  return (
    // expo-router's slot ref is typed for the child component, so the props are cast here.
    <Pressable {...(props as PressableProps)} style={styles.item}>
      <View
        style={[
          styles.itemPill,
          isFocused && { backgroundColor: 'rgba(0,0,0,0.07)' },
        ]}
      >
        <Image
          source={isFocused ? tab.activeIcon : tab.icon}
          style={styles.icon}
          contentFit="contain"
          tintColor={isFocused ? undefined : inactiveTint}
        />
        <Text style={[styles.label, { color: tint }]}>{tab.label}</Text>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  bar: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    paddingHorizontal: 6,
    paddingVertical: 6,
    borderRadius: radii.full,
    overflow: 'hidden',
    borderWidth: 1.5,
  },
  item: {
    flex: 1,
  },
  itemPill: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 8,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: 'transparent',
  },
  itemPillActive: {},
  icon: {
    width: 22,
    height: 22,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
})
