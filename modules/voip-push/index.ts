import {
  EventEmitter,
  requireOptionalNativeModule,
  type EventSubscription,
} from 'expo-modules-core'

/**
 * iOS only. PushKit VoIP token and CallKit incoming calls.
 * On other platforms, or when the native module is missing, every call is a no-op.
 */

type VoipPushEvents = {
  onVoipToken: (event: { token: string }) => void
  onCallAnswered: (event: CallDetails) => void
  onCallEnded: (event: { callId: string }) => void
}

export type CallDetails = {
  callId: string
  channelId?: string
  callKind?: 'audio' | 'video'
  callerName?: string
}

type VoipPushNative = {
  ready(): void
  endCall(callId: string): void
}

const native = requireOptionalNativeModule<VoipPushNative>('VoipPush')
const emitter = native
  ? new EventEmitter<VoipPushEvents>(native as never)
  : null

export const voipPushAvailable = native != null

/** Subscribes to the VoIP token and call events, then tells native that JS is listening. */
export function subscribeVoipPush(handlers: {
  onToken?: (token: string) => void
  onAnswer?: (call: CallDetails) => void
  onEnd?: (callId: string) => void
}): () => void {
  if (!emitter || !native) return () => {}
  const subs: EventSubscription[] = [
    emitter.addListener('onVoipToken', (e) => handlers.onToken?.(e.token)),
    emitter.addListener('onCallAnswered', (e) => handlers.onAnswer?.(e)),
    emitter.addListener('onCallEnded', (e) => handlers.onEnd?.(e.callId)),
  ]
  native.ready()
  return () => subs.forEach((s) => s.remove())
}

/** Tells CallKit that a call has ended, such as when the caller cancels. */
export function endNativeCall(callId: string): void {
  native?.endCall(callId)
}
