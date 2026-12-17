/**
 * Error reporting entry point. Errors are logged in development only; no crash reporter is
 * configured in this build, so nothing is sent off the device.
 */

type ErrorContext = Record<string, unknown>

export function reportError(_error: unknown, _context?: ErrorContext) {
  // Intentionally silent: no console output, and no crash reporter is configured.
}
