import Constants from 'expo-constants'
import * as Updates from 'expo-updates'
import { Platform } from 'react-native'

export interface StoreUpdateInfo {
  latestVersion: string
  storeUrl: string
}

/** Compares dotted version strings like "1.2.10" numerically. Returns >0 if a is newer than b. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map((n) => parseInt(n, 10) || 0)
  const pb = b.split('.').map((n) => parseInt(n, 10) || 0)
  const length = Math.max(pa.length, pb.length)
  for (let i = 0; i < length; i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0)
    if (diff !== 0) return diff
  }
  return 0
}

/** The version this binary was built with, from app.config.ts. */
export function currentAppVersion(): string {
  return Constants.expoConfig?.version ?? '0.0.0'
}

/**
 * Downloads an over-the-air JavaScript update if one is published for this app version.
 * Returns true when an update is downloaded and ready to apply on the next reload.
 */
export async function downloadOtaUpdate(): Promise<boolean> {
  if (__DEV__ || !Updates.isEnabled) return false
  const result = await Updates.checkForUpdateAsync()
  if (!result.isAvailable) return false
  await Updates.fetchUpdateAsync()
  return true
}

/**
 * On iOS, asks the App Store whether a newer version of this app is published.
 * Returns null when there's no newer version, or when the app isn't on the store yet.
 * Android has no public lookup, so it returns null there.
 */
export async function checkStoreUpdate(): Promise<StoreUpdateInfo | null> {
  if (Platform.OS !== 'ios') return null
  const bundleId = Constants.expoConfig?.ios?.bundleIdentifier
  if (!bundleId) return null

  const response = await fetch(
    `https://itunes.apple.com/lookup?bundleId=${encodeURIComponent(bundleId)}`,
  )
  if (!response.ok) return null
  const body = (await response.json()) as {
    results?: { version?: string; trackViewUrl?: string }[]
  }
  const listing = body.results?.[0]
  if (!listing?.version || !listing.trackViewUrl) return null

  if (compareVersions(listing.version, currentAppVersion()) <= 0) return null
  return { latestVersion: listing.version, storeUrl: listing.trackViewUrl }
}

/** What the update sheet should show. */
export type UpdatePrompt =
  { kind: 'ota' } | { kind: 'store'; info: StoreUpdateInfo }

/** Runs both checks and returns the first update found, or null when the app is current. */
export async function findAppUpdate(): Promise<UpdatePrompt | null> {
  if (await downloadOtaUpdate()) return { kind: 'ota' }
  const storeUpdate = await checkStoreUpdate()
  return storeUpdate ? { kind: 'store', info: storeUpdate } : null
}
