import { useEffect, useState } from 'react'
import { Animated } from 'react-native'
import { useTheme } from '@/hooks/use-theme'
import { Icon } from '@/components/ui/Icon'
import type { SymbolViewProps } from 'expo-symbols'
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native'

import { colors } from '@/theme/colors'
import { Text } from './Text'

export interface TabItem<T extends string> {
  value: T
  label: string
  icon?: SymbolViewProps['name']
  badge?: number
}

interface TabsProps<T extends string> {
  tabs: TabItem<T>[]
  value: T
  onChange: (value: T) => void
  /** Set false to hug each label's width instead of splitting the row equally. @default true */
  stretch?: boolean
  /** Color of the active tab's underline. @default colors.light.primary[500] */
  indicatorColor?: string
  style?: StyleProp<ViewStyle>
}

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  stretch = true,
  indicatorColor = colors.light.primary[500],
  style,
}: TabsProps<T>) {
  const theme = useTheme()
  // The underline slides from the old tab to the new one, so each tab's position is measured.
  const [layouts, setLayouts] = useState<
    Record<string, { x: number; width: number }>
  >({})
  const [indicatorX] = useState(() => new Animated.Value(0))
  const [indicatorWidth] = useState(() => new Animated.Value(0))
  const activeX = layouts[value]?.x
  const activeWidth = layouts[value]?.width
  useEffect(() => {
    if (activeX === undefined || activeWidth === undefined) return
    Animated.parallel([
      Animated.spring(indicatorX, {
        toValue: activeX,
        damping: 20,
        stiffness: 220,
        useNativeDriver: false,
      }),
      Animated.spring(indicatorWidth, {
        toValue: activeWidth,
        damping: 20,
        stiffness: 220,
        useNativeDriver: false,
      }),
    ]).start()
  }, [activeX, activeWidth, indicatorX, indicatorWidth])

  return (
    <View style={[[styles.row, { borderBottomColor: theme.border }], style]}>
      {tabs.map((tab) => {
        const active = tab.value === value
        return (
          <Pressable
            key={tab.value}
            style={stretch ? styles.itemStretch : styles.itemInline}
            onPress={() => onChange(tab.value)}
            onLayout={(e) => {
              const { x, width } = e.nativeEvent.layout
              setLayouts((prev) =>
                prev[tab.value]?.x === x && prev[tab.value]?.width === width
                  ? prev
                  : { ...prev, [tab.value]: { x, width } },
              )
            }}
          >
            <View style={styles.labelRow}>
              {tab.icon && (
                <Icon
                  name={tab.icon}
                  size={16}
                  tintColor={active ? theme.text : theme.textSoft}
                />
              )}
              <Text
                style={[
                  [styles.label, { color: theme.textSoft }],
                  active && [styles.labelActive, { color: theme.text }],
                ]}
              >
                {tab.label}
              </Text>
              {!!tab.badge && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{tab.badge}</Text>
                </View>
              )}
            </View>
          </Pressable>
        )
      })}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.indicator,
          {
            backgroundColor: indicatorColor,
            left: indicatorX,
            width: indicatorWidth,
          },
        ]}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  itemInline: {
    paddingBottom: 12,
    marginRight: 24,
  },
  itemStretch: {
    flex: 1,
    alignItems: 'center',
    paddingBottom: 12,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
  },
  labelActive: {},
  indicator: {
    position: 'absolute',
    bottom: 0,
    height: 2,
    backgroundColor: colors.light.primary[500],
  },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.light.primary[100],
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.light.primary[600],
  },
})
