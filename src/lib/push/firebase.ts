import { NativeModules, Platform } from 'react-native'

type MessagingModule = typeof import('@react-native-firebase/messaging')
type NotifeeModule = typeof import('@notifee/react-native')

// Both modules are loaded on demand. A build without the native module must not crash
// the app on import (the same approach as src/lib/daily.ts).
let messagingModule: MessagingModule | null | undefined
let notifeeModule: NotifeeModule | null | undefined

export function loadMessaging(): MessagingModule | null {
  if (messagingModule === undefined) {
    const native = NativeModules as Record<string, unknown>
    if (!native.RNFBAppModule) {
      messagingModule = null
    } else {
      try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        messagingModule =
          require('@react-native-firebase/messaging') as MessagingModule
      } catch {
        messagingModule = null
      }
    }
  }
  return messagingModule
}

/** The Notifee module: `default` is the API, `AndroidImportance` the enum. */
export function loadNotifee(): NotifeeModule | null {
  if (notifeeModule === undefined) {
    const native = NativeModules as Record<string, unknown>
    if (!native.NotifeeApiModule) {
      notifeeModule = null
    } else {
      try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        notifeeModule = require('@notifee/react-native') as NotifeeModule
      } catch {
        notifeeModule = null
      }
    }
  }
  return notifeeModule
}

/**
 * The messaging instance, or null when Firebase is not set up in this build (no key files,
 * so the default app does not exist). Callers then skip push instead of crashing.
 */
export function messagingInstance(
  fm: MessagingModule,
): ReturnType<MessagingModule['getMessaging']> | null {
  try {
    return fm.getMessaging()
  } catch {
    return null
  }
}

export function pushPlatform(): 'IOS' | 'ANDROID' {
  return Platform.OS === 'ios' ? 'IOS' : 'ANDROID'
}
