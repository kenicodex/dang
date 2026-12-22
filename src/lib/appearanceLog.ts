/**
 * Logs for the appearance (theme) flow: the device theme listener, the user's choice,
 * and the scheme the app resolves. Filter the console with "[appearance]".
 */

const PREFIX = '[appearance]'

export function logAppearance(
  message: string,
  details?: Record<string, unknown>,
) {
  const time = new Date().toISOString()
  if (details) {
    console.log(PREFIX, time, message, details)
  } else {
    console.log(PREFIX, time, message)
  }
}
