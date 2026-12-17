import {
  TabList,
  Tabs,
  TabSlot,
  TabTrigger,
  TabTriggerSlotProps,
} from 'expo-router/ui'
import type { SymbolViewProps } from 'expo-symbols'
import { Pressable, PressableProps, StyleSheet, View } from 'react-native'
import { Text } from '@/components/ui/Text'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { GlassView } from '@/components/ui/GlassView'
import { Icon } from '@/components/ui/Icon'
import { useTheme } from '@/hooks/use-theme'
import { colors } from '@/theme/colors'
import { radii } from '@/theme/radii'

interface TabConfig {
  name: string
  href: string
  label: string
  icon: SymbolViewProps['name']
  activeIcon: SymbolViewProps['name']
}

const TABS: TabConfig[] = [
  {
    name: 'home',
    href: '/home',
    label: 'Home',
    icon: 'house',
    activeIcon: 'house.fill',
  },
  {
    name: 'community',
    href: '/community',
    label: 'Spaces',
    icon: 'person.2',
    activeIcon: 'person.2.fill',
  },
  {
    name: 'events',
    href: '/events',
    label: 'Events',
    icon: 'calendar',
    activeIcon: 'calendar',
  },
  {
    name: 'chat',
    href: '/chat',
    label: 'Chat',
    icon: 'message',
    activeIcon: 'message.fill',
  },
]

export default function AppTabs() {
  const insets = useSafeAreaInsets()
  const theme = useTheme()

  return (
    <Tabs style={styles.root}>
      <TabSlot />
      <TabList asChild>
        <GlassView
          glassEffectStyle="regular"
          glow={false}
          isInteractive
          style={StyleSheet.flatten([
            styles.bar,
            {
              bottom: insets.bottom + 8,
              // Translucent tint of the theme's tab bar colour, with a matching hairline.
              backgroundColor: `${theme.tabBar}B3`,
              borderColor: theme.border,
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
        </GlassView>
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
  // The active tab is a filled brand pill with white content, in both modes.
  const tint = isFocused ? colors.light.neutral.white : theme.text

  return (
    // expo-router's slot ref is typed for the child component, so the props are cast here.
    <Pressable {...(props as PressableProps)} style={styles.item}>
      <View
        style={[styles.itemPill, isFocused && { backgroundColor: theme.brand }]}
      >
        <Icon
          name={isFocused ? tab.activeIcon : tab.icon}
          size={22}
          tintColor={tint}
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
    borderWidth: 1,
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
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
})
