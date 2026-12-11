import axios from 'axios'

export const TIMEOUT_MESSAGE =
  'The server took too long to respond. Check your connection and try again.'
export const OFFLINE_MESSAGE =
  'No connection to the server. Check your internet and try again.'

/**
 * Turns a transport-level Axios failure (no HTTP response) into a user-facing message.
 * Returns null for anything else, so the caller can keep the original error.
 */
export function describeNetworkError(err: unknown): string | null {
  if (!axios.isAxiosError(err) || err.response) return null
  const timedOut =
    err.code === 'ECONNABORTED' ||
    err.code === 'ETIMEDOUT' ||
    /timeout/i.test(err.message)
  if (timedOut) return TIMEOUT_MESSAGE
  return OFFLINE_MESSAGE
}
