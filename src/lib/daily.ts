import { NativeModules } from 'react-native'

type DailyModule = typeof import('@daily-co/react-native-daily-js')

// Loaded on demand: a build without the native call module must not crash the whole app at import.
let dailyModule: DailyModule | null | undefined
export function loadDaily(): DailyModule | null {
  if (dailyModule === undefined) {
    // Check the native modules first: requiring the JS package without them logs a fatal-looking error.
    const native = NativeModules as Record<string, unknown>
    if (!native.WebRTCModule || !native.DailyNativeUtils) {
      dailyModule = null
      return null
    }
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      dailyModule = require('@daily-co/react-native-daily-js') as DailyModule
    } catch {
      dailyModule = null
    }
  }
  return dailyModule
}
