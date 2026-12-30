import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native'

/** Distance (px) from the bottom at which the next page starts loading. */
export const END_THRESHOLD = 400

/** True when the user has scrolled to within END_THRESHOLD px of the bottom. */
export function isNearEnd(e: NativeSyntheticEvent<NativeScrollEvent>): boolean {
  const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent
  return (
    contentOffset.y + layoutMeasurement.height >=
    contentSize.height - END_THRESHOLD
  )
}

/**
 * True when the content is too short to scroll to its bottom. The next page
 * must load in that case too, or the list never reaches the end trigger.
 */
export function fitsOnScreen(contentHeight: number, layoutHeight: number) {
  return contentHeight <= layoutHeight + END_THRESHOLD
}
