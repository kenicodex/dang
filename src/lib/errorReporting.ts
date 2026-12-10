/**
 * Central crash/error reporting entry point.
 *
 * Sentry is wired in via `initErrorReporting` once `EXPO_PUBLIC_SENTRY_DSN` is set.
 * Without a DSN, errors are logged in development and otherwise dropped, so the
 * app still runs in builds that have no reporter configured.
 */

type ErrorContext = Record<string, unknown>

let reporter: ((error: unknown, context?: ErrorContext) => void) | null = null

export function setErrorReporter(
  fn: (error: unknown, context?: ErrorContext) => void,
) {
  reporter = fn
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
