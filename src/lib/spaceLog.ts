/**
 * Logs for space details. Filter the console with "[space]".
 */

const PREFIX = '[space]'

export function logSpace(message: string, details?: Record<string, unknown>) {
  const time = new Date().toISOString()
  if (details) {
    console.log(PREFIX, time, message, details)
  } else {
    console.log(PREFIX, time, message)
  }
}
