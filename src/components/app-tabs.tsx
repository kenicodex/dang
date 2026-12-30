import {
  TabList,
  Tabs,
  TabSlot,
  TabTrigger,
  TabTriggerSlotProps,
} from 'expo-router/ui'
import { Image, type ImageSource } from 'expo-image'
import { usePathname } from 'expo-router'
import { useEffect, useState } from 'react'
import {
  Animated,
  LayoutChangeEvent,
  Platform,
  Pressable,
  PressableProps,
  StyleSheet,
  View,
} from 'react-native'
import { Text } from '@/components/ui/Text'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { GlassView } from '@/components/ui/GlassView'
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

const BAR_PADDING = 6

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
  const scheme = useResolvedScheme()
  // The Android/fallback glass is dark by default; in light mode use a light frost instead.
  const barTint =
    scheme === 'light' && Platform.OS !== 'ios'
      ? 'rgba(255,255,255,0.78)'
      : undefined
  const [barWidth, setBarWidth] = useState(0)

  return (
    <Tabs style={styles.root}>
      <TabSlot />
      <TabList asChild>
        <View
          onLayout={(e: LayoutChangeEvent) =>
            setBarWidth(e.nativeEvent.layout.width)
          }
          style={StyleSheet.flatten([
            styles.bar,
            { bottom: insets.bottom + 8 },
          ])}
        >
          {/* The glass sits behind the tabs: liquid glass on iOS, a frosted fallback elsewhere. */}
          <GlassView
            radius="full"
            glassEffectStyle="regular"
            glow={false}
            tintColor={barTint}
            style={StyleSheet.absoluteFill}
          />
          <SlidingPill barWidth={barWidth} />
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

/** Soft grey pill that slides under the focused tab instead of jumping. */
function SlidingPill({ barWidth }: { barWidth: number }) {
  const pathname = usePathname()
  const index = Math.max(
    0,
    TABS.findIndex(
      (t) => pathname === t.href || pathname.startsWith(`${t.href}/`),
    ),
  )
  const itemWidth =
    barWidth > 0 ? (barWidth - BAR_PADDING * 2) / TABS.length : 0
  const [translateX] = useState(() => new Animated.Value(0))

  useEffect(() => {
    Animated.spring(translateX, {
      toValue: index * itemWidth,
      damping: 20,
      stiffness: 240,
      useNativeDriver: true,
    }).start()
  }, [index, itemWidth, translateX])

  if (itemWidth === 0) return null
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.pill, { width: itemWidth, transform: [{ translateX }] }]}
    />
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
      <View style={styles.itemPill}>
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
    paddingHorizontal: BAR_PADDING,
    paddingVertical: BAR_PADDING,
    borderRadius: radii.full,
    overflow: 'hidden',
  },
  pill: {
    position: 'absolute',
    left: BAR_PADDING,
    top: BAR_PADDING,
    bottom: BAR_PADDING,
    borderRadius: 24,
    backgroundColor: 'rgba(0,0,0,0.07)',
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
  icon: {
    width: 22,
    height: 22,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
})
