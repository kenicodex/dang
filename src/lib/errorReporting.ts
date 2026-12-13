/**
 * Error reporting entry point. Errors are logged in development only; no crash reporter is
 * configured in this build, so nothing is sent off the device.
 */

type ErrorContext = Record<string, unknown>

export function reportError(error: unknown, context?: ErrorContext) {
  if (__DEV__) {
    console.warn('[error]', error, context ?? '')
  }
}
