/**
 * Central crash/error reporting entry point.
 *
 * Sentry is wired in via `initErrorReporting` once `EXPO_PUBLIC_SENTRY_DSN` is set.
 * Without a DSN, errors are logged in development and otherwise dropped, so the
 * app still runs in builds that have no reporter configured.
 */

import * as Sentry from '@sentry/react-native'

type ErrorContext = Record<string, unknown>

let reporter: ((error: unknown, context?: ErrorContext) => void) | null = null

export function setErrorReporter(
  fn: (error: unknown, context?: ErrorContext) => void,
) {
  reporter = fn
}

/**
 * Starts Sentry when EXPO_PUBLIC_SENTRY_DSN is set. Without a DSN (local dev, CI) nothing
 * is sent. Session Replay and PII are off: replays record screen contents, and this app
 * shows chats and account details.
 */
export function initErrorReporting() {
  const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN
  if (!dsn) return
  try {
    Sentry.init({
      dsn,
      sendDefaultPii: false,
      enabled: !__DEV__,
      tracesSampleRate: 0.2,
    })
    setErrorReporter((error, context) => {
      Sentry.captureException(error, context ? { extra: context } : undefined)
    })
  } catch (err) {
    // A binary without the Sentry native module must still launch; reporting just stays off.
    console.warn('[error] Sentry could not start', err)
  }
}

export function reportError(error: unknown, context?: ErrorContext) {
  if (__DEV__) {
    console.warn('[error]', error, context ?? '')
  }
  try {
    reporter?.(error, context)
  } catch {
    // Reporting must never throw into the app.
  }
}
