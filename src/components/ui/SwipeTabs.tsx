import {
  ComponentRef,
  ReactNode,
  RefObject,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import {
  NativeScrollEvent,
  ScrollViewProps,
  NativeSyntheticEvent,
  ScrollView,
  StyleProp,
  View,
  ViewStyle,
  useWindowDimensions,
} from 'react-native'
import { ScrollView as GestureScrollView } from 'react-native-gesture-handler'

import { useTheme } from '@/hooks/use-theme'
import { Tabs, type TabItem } from './Tabs'

interface SwipeTabsProps<T extends string> {
  tabs: TabItem<T>[]
  value: T
  onChange: (value: T) => void
  /** Set false to switch pages only by tapping the tab row. */
  swipeable?: boolean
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
   * With scrollProps and no header, each page scrolls vertically on its own.
   */
  header?: ReactNode
  /** Props for each page's vertical scroll in header mode (for example refreshControl). */
  scrollProps?: ScrollViewProps
  /** Wraps the tab row, for example in a horizontal scroll view when the labels overflow. */
  tabsWrapper?: (tabs: ReactNode) => ReactNode
}

/** Space between neighbouring pages while swiping. */
const PAGE_GUTTER = 16

type NestedScrollRef = RefObject<unknown>

/** Lets nested horizontal lists register with the nearest SwipeTabs pager. */
const SwipeNestedContext = createContext<(ref: NestedScrollRef) => () => void>(
  () => () => {},
)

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
  swipeable = true,
}: SwipeTabsProps<T>) {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions()
  // In header mode the pager sits inside the page's padding, so measure the room it really gets.
  const [pagerWidth, setPagerWidth] = useState(0)
  const width = header && pagerWidth > 0 ? pagerWidth : windowWidth
  const pagerRef = useRef<ScrollView>(null)
  // Nested horizontal lists the pager must wait for. A list that is being
  // scrolled keeps the touch, and the pager only takes swipes it does not claim.
  const [nestedRefs, setNestedRefs] = useState<NestedScrollRef[]>([])
  const registerNested = useCallback((ref: NestedScrollRef) => {
    setNestedRefs((prev) => (prev.includes(ref) ? prev : [...prev, ref]))
    return () => setNestedRefs((prev) => prev.filter((r) => r !== ref))
  }, [])
  const theme = useTheme()
  const [pageHeights, setPageHeights] = useState<Record<string, number>>({})
  const order = tabs.map((t) => t.value)
  const index = Math.max(0, order.indexOf(value))

  // Keep the pager in step when the tab changes from outside (for example a deep link).
  useEffect(() => {
    pagerRef.current?.scrollTo({ x: index * width, animated: true })
    // Only re-run when the selected tab or width changes.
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
    <View
      key={t.value}
      style={{
        width,
        flex: header ? undefined : 1,
        // Half the gutter on each side, so neighbouring pages never touch while swiping.
        paddingHorizontal: PAGE_GUTTER / 2,
      }}
      onLayout={
        header
          ? (e) => {
              const h = e.nativeEvent.layout.height
              setPageHeights((prev) =>
                prev[t.value] === h ? prev : { ...prev, [t.value]: h },
              )
            }
          : undefined
      }
    >
      {header ? (
        children(t.value)
      ) : scrollProps ? (
        // Without a header, each page still scrolls on its own, so only the content swipes.
        <PageScroll style={{ flex: 1 }} {...scrollProps}>
          {children(t.value)}
        </PageScroll>
      ) : (
        children(t.value)
      )}
    </View>
  ))

  if (header) {
    // The whole page scrolls vertically. The tab row sticks to the top, and only the
    // content below it swipes sideways. The pager takes the height of the visible page.
    // At least one screen tall, so the page can always scroll even when a tab's content is short.
    const currentHeight = Math.max(pageHeights[order[index]] ?? 0, windowHeight)
    return (
      <SwipeNestedContext.Provider value={registerNested}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          stickyHeaderIndices={[1]}
          {...scrollProps}
        >
          {header}
          <View style={{ backgroundColor: theme.bg }}>
            {tabsWrapper ? tabsWrapper(tabsEl) : tabsEl}
          </View>
          <View
            style={{ width: '100%' }}
            onLayout={(e) => {
              const w = e.nativeEvent.layout.width
              setPagerWidth((prev) => (prev === w ? prev : w))
            }}
          >
            <GestureScrollView
              ref={pagerRef}
              horizontal
              pagingEnabled
              enabled={swipeable}
              waitFor={nestedRefs}
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={settle}
              contentOffset={{ x: index * width, y: 0 }}
              style={{ height: currentHeight }}
              contentContainerStyle={{ alignItems: 'flex-start' }}
            >
              {pages}
            </GestureScrollView>
          </View>
        </ScrollView>
      </SwipeNestedContext.Provider>
    )
  }

  return (
    <>
      {tabsWrapper ? tabsWrapper(tabsEl) : tabsEl}
      <SwipeNestedContext.Provider value={registerNested}>
        <GestureScrollView
          ref={pagerRef}
          horizontal
          pagingEnabled
          enabled={swipeable}
          waitFor={nestedRefs}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={settle}
          contentOffset={{ x: index * width, y: 0 }}
          style={{ flex: 1 }}
          contentContainerStyle={{ flexGrow: 1 }}
        >
          {pages}
        </GestureScrollView>
      </SwipeNestedContext.Provider>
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

/**
 * A horizontal list inside a SwipeTabs page (chips, card rows). Dragging it scrolls
 * the list and does not change the page. Use it in place of a horizontal ScrollView.
 */
export function SwipeNestedScrollView(props: ScrollViewProps) {
  const ref = useRef<ComponentRef<typeof GestureScrollView>>(null)
  const register = useContext(SwipeNestedContext)
  useEffect(() => register(ref), [register])
  return <GestureScrollView ref={ref} {...(props as object)} />
}
