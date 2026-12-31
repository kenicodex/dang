import { apiClient } from '@/api/client'

export type PushPlatform = 'IOS' | 'ANDROID' | 'WEB'

/** Registers this device's FCM token so the server can send it push notifications. */
export const pushApi = {
  registerToken: (token: string, platform: PushPlatform) =>
    apiClient.post('/users/me/push-tokens', { token, platform }),
  unregisterToken: (token: string) =>
    apiClient.delete(`/users/me/push-tokens/${encodeURIComponent(token)}`),
}
