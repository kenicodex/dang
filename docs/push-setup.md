# Push notifications and call ringtones: setup

The code is in place. It runs once the Firebase key files are added and a new native build is made.
Without the key files the app still builds and runs, and push is skipped.

## 1. Add the Firebase key files (not committed; see .gitignore)

| Platform | File | Where it goes |
| --- | --- | --- |
| Android | `google-services.json` | project root (next to `app.config.ts`) |
| iOS | `GoogleService-Info.plist` | project root |

Get both from the Firebase console: Project settings → Your apps. Use the Android package
`com.danglifestyle.app` (or `.dev` / `.preview` for those builds) and the matching iOS bundle id.

`app.config.ts` only wires the files in when both exist, so the build works without them.

## 2. Apple (iOS) push setup

- In the Apple Developer portal, enable Push Notifications for the bundle id.
- Create an APNs auth key (.p8) and upload it in the Firebase console: Project settings →
  Cloud Messaging → Apple app configuration.

## 3. Backend (FCM sender)

The backend sends with the Firebase Admin SDK, using a service account key from the Firebase
console. That key stays on the server only.

The app registers its token with `POST /users/me/push-tokens` ({ token, platform }) and removes
it with `DELETE /users/me/push-tokens/{token}` on sign-out.

### Payload contract for calls

Send calls as **data** messages with high priority. Every value must be a string:

```
type         "call.incoming" | "call.missed" | "message" | other types
channelId    chat channel id the call belongs to
callId       call session id
callKind     "audio" | "video"
callerName   name shown on the incoming call screen
route        optional in-app route, for example "/(chat)/thread/<id>"
```

FCM example for an incoming call (Admin SDK, Node):

```js
admin.messaging().send({
  token,
  android: { priority: 'high' },
  apns: { headers: { 'apns-priority': '10' }, payload: { aps: { 'content-available': 1 } } },
  data: { type: 'call.incoming', channelId, callId, callKind: 'video', callerName },
})
```

## 4. Ringtones

- Files: `assets/sounds/ringtone_voice.wav` and `assets/sounds/ringtone_video.wav`.
  They are generated placeholder tones. Replace them with the real ringtones, keeping the same
  file names (or update `src/lib/calls/ringtone.ts` and `plugins/with-ringtones.js`).
- Android: `plugins/with-ringtones.js` copies the files into the app's raw resources during
  prebuild, and the notification channels `calls-voice-v1` and `calls-video-v1` use them.
  Android fixes a channel's sound once it is created, so change the channel id (for example to
  `-v2`) if you change a sound after installing.
- iOS: the notification sound must be added to the Xcode target's resources (it is not copied
  automatically). Until then iOS uses the default sound. The in-app ringing still plays through
  expo-audio.

## 5. Build

```
# Android (local, after adding google-services.json)
cd android && ./gradlew assembleRelease

# or with EAS
eas build -p android --profile preview
```

Push does not reach the native build in Expo Go. Test on a development or release build.

## Not included yet

- A full-screen native call screen when the app is closed (CallKit on iOS, ConnectionService
  on Android). Today a call push shows a notification that opens the in-app incoming call
  screen when tapped.
- Outgoing ringback tone while calling someone.
