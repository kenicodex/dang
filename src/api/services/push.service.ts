import { apiClient } from '@/api/client'

export type PushPlatform = 'IOS' | 'ANDROID' | 'WEB'

/** Registers this device's FCM token so the server can send it push notifications. */
export const pushApi = {
  /**
   * `voipToken` is the iOS PushKit token. Send it only on iOS, and only once the backend
   * accepts the field (see docs/specs/push-and-calls.md, section 5.3).
   */
  registerToken: (token: string, platform: PushPlatform, voipToken?: string) =>
    apiClient.post('/users/me/push-tokens', {
      token,
      platform,
      ...(voipToken ? { voipToken } : {}),
    }),
  unregisterToken: (token: string) =>
    apiClient.delete(`/users/me/push-tokens/${encodeURIComponent(token)}`),
}
