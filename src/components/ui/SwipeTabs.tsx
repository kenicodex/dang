import { ReactNode, useEffect, useRef } from 'react'
import {
  NativeScrollEvent,
  ScrollViewProps,
  NativeSyntheticEvent,
  ScrollView,
  ScrollViewInstance,
  StyleProp,
  View,
  ViewStyle,
  useWindowDimensions,
} from 'react-native'

import { Tabs, type TabItem } from './Tabs'

interface SwipeTabsProps<T extends string> {
  tabs: TabItem<T>[]
  value: T
  onChange: (value: T) => void
  /** Style for the tab row. */
  style?: StyleProp<ViewStyle>
  /** Passed to the tab row. @default true */
  stretch?: boolean
  /** Passed to the tab row's underline. */
  indicatorColor?: string
  /**
   * Content for one page. Called once per tab, with that page's tab value, so each
   * page shows its own content while swiping (not the selected tab's content).
   */
  children: (tab: T) => ReactNode
  /**
   * Optional header that scrolls with the page (for example a profile cover).
   * When set, each page is its own vertical scroll view: header, tab row, then content.
   * When omitted, the tab row stays fixed and each page fills the space below it.
   */
  header?: ReactNode
  /** Props for each page's vertical scroll in header mode (for example refreshControl). */
  scrollProps?: ScrollViewProps
  /** Wraps the tab row, for example in a horizontal scroll view when the labels overflow. */
  tabsWrapper?: (tabs: ReactNode) => ReactNode
}

/** Tabs you can also swipe between. Tapping a tab slides to its page; swiping updates the tab. */
export function SwipeTabs<T extends string>({
  tabs,
  value,
  onChange,
  style,
  stretch,
  indicatorColor,
  children,
  header,
  scrollProps,
  tabsWrapper,
}: SwipeTabsProps<T>) {
  const { width } = useWindowDimensions()
  const pagerRef = useRef<ScrollViewInstance>(null)
  const order = tabs.map((t) => t.value)
  const index = Math.max(0, order.indexOf(value))

  // Keep the pager in step when the tab changes from outside (for example a deep link).
  useEffect(() => {
    pagerRef.current?.scrollTo({ x: index * width, animated: true })
    // Only re-run when the selected tab or width changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, width])

  const tabsEl = (
    <Tabs
      tabs={tabs}
      value={value}
      onChange={onChange}
      style={style}
      stretch={stretch}
      indicatorColor={indicatorColor}
    />
  )

  const settle = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const page = Math.round(e.nativeEvent.contentOffset.x / width)
    const next = order[page]
    if (next !== undefined && next !== value) onChange(next)
  }

  const pages = tabs.map((t) => (
    <View key={t.value} style={{ width, flex: header ? undefined : 1 }}>
      {header ? (
        <PageScroll {...scrollProps}>
          {header}
          {tabsWrapper ? tabsWrapper(tabsEl) : tabsEl}
          {children(t.value)}
        </PageScroll>
      ) : (
        children(t.value)
      )}
    </View>
  ))

  if (header) {
    return (
      <ScrollView
        ref={pagerRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={settle}
        contentOffset={{ x: index * width, y: 0 }}
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1 }}
      >
        {pages}
      </ScrollView>
    )
  }

  return (
    <>
      {tabsWrapper ? tabsWrapper(tabsEl) : tabsEl}
      <ScrollView
        ref={pagerRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={settle}
        contentOffset={{ x: index * width, y: 0 }}
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1 }}
      >
        {pages}
      </ScrollView>
    </>
  )
}

/** A vertical scroll for one page in header mode. */
function PageScroll({
  children,
  ...props
}: ScrollViewProps & { children: ReactNode }) {
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      {...props}
    >
      {children}
    </ScrollView>
  )
}
