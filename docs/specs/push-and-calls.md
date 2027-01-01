# Spec: push notifications and call ringing

Written for: backend engineers. Covers what the server must do so that the mobile app
can deliver push notifications and ring for incoming voice and video calls.

Status: draft, updated after the app-side work. Items marked **[swagger change]** change the
public API contract and need an update to `swagger-docs.json`.

## Implementation status

| Area | App | Backend | Swagger |
| --- | --- | --- | --- |
| Token register and unregister (section 2) | Done: registers on sign-in, removes on sign-out | Pending: storage and cleanup rules | Exists: `POST` and `DELETE /users/me/push-tokens` |
| `call.incoming` ring (sections 4, 5.2) | Done: full-screen ring with ringtone, opens the call in join mode | Pending: send the push | Exists: call start endpoint |
| `call.missed` (section 5.2) | Done: tap opens the chat thread | Pending: send the push | n/a |
| `call.cancelled` (section 5.2) | **Pending:** not handled, so the ring continues until its 45-second timeout | Pending | n/a |
| iPhone VoIP push and CallKit (section 5.3) | Done: PushKit token sent with the FCM token; VoIP pushes reported to CallKit at once; answering opens the call in join mode. **Pending:** decline is not reported to the server; `call.cancelled` does not end the CallKit call | Pending: store `voipToken`, send VoIP pushes to APNs | **[swagger change]**: add optional `voipToken` to the push-token body |
| Call kind in the start body (section 5.1) | **Pending:** the app does not send `kind` yet | Pending | **[swagger change]** |
| `message` push (section 4) | Done: notification on the messages channel. Opens `route` from the data | Pending | n/a |
| `live.incoming` ring (section 10) | Done: ring screen, joins the room | Pending: send the push. Events start on Daily's meeting-started webhook | Exists: space and learning start endpoints; event rooms use the Daily webhook |
| `live.reminder` and `live.ended` (section 10) | Done: tap opens the room | Pending | Exists: remind and end endpoints |
| Preferences `calls` and `messages` (section 6) | **Pending:** no switch in the app yet | Pending | **[swagger change]** |
| Deep link mapping (section 7) | Done: `deepLink` is mapped through `routeForNotification`, `route` as fallback | Send `deepLink` as the API path | n/a |

## 1. Background

The mobile app registers an FCM token per device and calls the existing endpoints for
chat calls. It already handles the client side:

- Registers its token with `POST /users/me/push-tokens`.
- Removes it with `DELETE /users/me/push-tokens/{token}` on sign-out.
- Shows an incoming-call screen with a looping ringtone when it receives a
  `call.incoming` push, and opens the call with `mode=join`.

The server has to send the pushes. Without them, calls never ring while the app is closed.
Calls don't ring while the app is open either, because the backend sends no real-time call
event yet (see section 4.1).

## 2. Token management

| Rule | Detail |
| --- | --- |
| Storage | One row per `(userId, token)`, with `platform` (IOS, ANDROID, WEB) and `createdAt`. |
| Idempotent register | Registering a token that already exists for the user updates `updatedAt` and returns 201. It must not create a duplicate. |
| Token owned by another user | If the same token is registered by a different user, move it to the new user (a device changes hands on sign-in). |
| Unregister | `DELETE` removes the row. Unknown tokens return 200 (no error). |
| Invalid tokens | When FCM reports `UNREGISTERED` or `INVALID_ARGUMENT` for a token, delete the row. |
| Limits | Cap a user at 20 tokens. Drop the oldest when the cap is reached. |

## 3. Sending

- Use the Firebase Admin SDK with a service account. The key stays on the server only.
- Use one Firebase project for all environments. Each app variant (dev, preview, production)
  registers its own Android and iOS app in that project, so tokens for one variant are not
  valid for another. Send to the tokens of the app variant that owns them.
- Call and message pushes are **data-only** messages (no `notification` block), so the
  app controls how they are displayed. Other types may include a `notification` block.
- All data values are strings.

### Delivery settings

| Platform | Setting |
| --- | --- |
| Android | `android.priority = "high"`. `android.ttl` = 60 seconds for `call.*`, 24 hours for others. |
| iOS | Background (data-only) pushes use `apns-push-type: background` with `apns-priority: 5`. Apple holds back background pushes sent at priority 10, and does not deliver them to an app the user has swiped closed. |
| iOS | Call pushes while the app is closed do not ring reliably through FCM. See section 5.3 (VoIP push). |

## 4. Push types

Every push has a `type` in its data.

| `type` | Sent when | Recipients | Data keys |
| --- | --- | --- | --- |
| `call.incoming` | A call starts in a chat | Every member of the chat except the caller, minus blocked users | `channelId`, `callId`, `callKind`, `callerName` |
| `call.missed` | A call ends and nobody joined | Members who did not join | `channelId`, `callId`, `callerName` |
| `call.cancelled` | The caller ends the call before anyone joins | Members who received `call.incoming` | `channelId`, `callId` |
| `message` | A new chat message | Members of the chat except the sender, who have not muted it | `channelId`, `messageId`, `senderName`, `title`, `body` |
| `live.incoming`, `live.reminder`, `live.ended` | Live rooms, events and learning sessions (section 10) | Per section 10 | `liveKind`, `liveId`, `spaceId`, `title`, `hostName` |
| other | Existing bell notifications | As today | `route` plus any existing fields |

Field values:

- `callKind`: `"audio"` or `"video"`.
- `callerName`: the caller's display name, at most 60 characters.
- `route`: an app route starting with `/`, for example `/(chat)/thread/<channelId>`. Build it
  on the server. See section 7 for `deepLink`.

### Example: incoming video call

```json
{
  "token": "<device token>",
  "android": { "priority": "high", "ttl": "60s" },
  "apns": {
    "headers": { "apns-priority": "5", "apns-push-type": "background" },
    "payload": { "aps": { "content-available": 1 } }
  },
  "data": {
    "type": "call.incoming",
    "channelId": "chan_123",
    "callId": "call_456",
    "callKind": "video",
    "callerName": "Amina"
  }
}
```

### 4.1 What triggers each push

Each push is sent when the event below happens on the server. The app also receives some of
these events in real time while it is open (see the last table).

| Push | Trigger | Where it starts | Status |
| --- | --- | --- | --- |
| `message` | A member sends a chat message | The app sends messages straight to Stream Chat (`channel.sendMessage`, `src/lib/chat/useChat.ts`), not through this backend. The backend learns about the message only from a Stream webhook (`message.new`). | Pending: set up the webhook in the Stream dashboard, then send the push |
| `call.incoming` | A call starts in a chat | `POST /chat/{channelId}/call` | Pending: send the push |
| `call.missed` | A call ends with nobody joined | `DELETE /chat/{channelId}/call`, or the 60-second timeout in section 5.4 | Pending: send the push and run the timeout job |
| `call.cancelled` | The caller ends the call before anyone joins | `DELETE /chat/{channelId}/call` before anyone joins | Pending: send the push |
| VoIP push (iPhone) | Same as `call.incoming` | Same endpoint, sent to APNs instead of FCM (section 5.3) | Pending: store `voipToken`, send to APNs |
| `live.incoming` (space) | A space live room starts | `POST /spaces/{id}/live-rooms`, or `POST /admin/spaces/{spaceId}/live-rooms/{id}/publish` | Pending: send the push |
| `live.incoming` (learning) | A learning session starts | `POST /admin/learning/live-sessions/{sessionId}/start`, or `PATCH /learning/lessons/{id}/live/start` | Pending: send the push |
| `live.incoming` (event) | The event room's meeting starts | Daily's "meeting started" webhook for the room (section 10) | Pending: handle the webhook and send the push |
| `live.reminder` | A host sends a reminder | `POST /admin/spaces/{spaceId}/live-rooms/{id}/remind` | Pending: send the push |
| `live.ended` | A room ends and the host chose to notify | The room's end endpoint | Pending: send the push |

**Real-time events the app already receives (not push)**

| Channel | Events | Source |
| --- | --- | --- |
| Stream Chat websocket | `message.new`, `message.updated`, `message.deleted`, `message.read`, `message.delivered`, and notification events | Stream, which the app reads directly |
| Socket.IO (`BASE_URL`, `src/realtime/socket.ts`) | `notifications.changed`, `payment.updated`, `account.updated`, `space.pending.changed`, `space.posts.new`, `liveRoom.speaking`, `liveRoom.state`, `liveRoom.speakers.changed`, `liveRoom.hands.changed` | This backend |
| Daily call events | Participant joins, leaves and updates; app messages | Daily, inside a live call |

**Not sent in real time:** the call events (`call.incoming`, `call.missed`, `call.cancelled`).
The app has no socket listener for them, so a call rings only from its push. Adding these
events to the socket would let the app ring while it is open.

Pusher is not used.

## 5. Call lifecycle and the API

Current endpoints (from swagger):

- `POST /chat/{channelId}/call`: start a call.
- `POST /chat/{channelId}/call/join`: join the call in progress.
- `DELETE /chat/{channelId}/call`: end the call.

### 5.1 Starting a call with its kind **[swagger change]**

`POST /chat/{channelId}/call` has no request body today, so the server cannot know whether
the call is audio or video. Add a body:

```json
{ "kind": "AUDIO" }   // or "VIDEO"; required, defaults to AUDIO when omitted
```

The response already returns the Daily room (`roomUrl`, `token`, `callId`). The server
stores `kind` on the call and uses it in the push. The app currently sends `kind` only
through the screen route, so the client change to send `kind` in the body is also needed.

### 5.2 Push rules

- Starting a call sends `call.incoming` to the other members of the chat, once.
- Joining does not send a push.
- Ending the call with nobody else joined sends `call.missed` to members who never
  joined. Ending a call after people joined sends no push.
- A caller who ends a call before anyone joins also sends `call.cancelled` to the members
  who got `call.incoming`.
- If a call is already active, starting one again returns the active call and does not
  send a second push.

### 5.3 iPhone: calls when the app is closed (VoIP push and CallKit)

Apple does not deliver background pushes to an app the user has swiped closed, and background
pushes are throttled. So on iPhone a call push sent through FCM does not reliably ring while the
app is closed. For calls to ring with the app closed, the iPhone uses Apple's VoIP push
(PushKit) and CallKit. The app side is built (`modules/voip-push`, `src/lib/calls/voipPush.ts`).
The server side is pending.

**How the app works**

1. At launch, the app registers with PushKit and gets a **VoIP token**. This is separate from the
   FCM token.
2. The app sends the VoIP token with the FCM token: `POST /users/me/push-tokens` with
   `{ "token": "<fcm token>", "platform": "IOS", "voipToken": "<voip token>" }`. `voipToken` is
   optional.
3. When a VoIP push arrives, the app reports the call to CallKit right away, which shows the
   system call screen and ringtone. Apple requires this for every VoIP push.
4. If the user answers, the app opens the call in join mode:
   `/(chat)/call/<callId>?kind=<kind>&mode=join`.

**What the server sends**

- **Transport:** APNs directly, not through Firebase.
- **Headers:**
  - `apns-push-type: voip`
  - `apns-topic: <bundle id>.voip`. Production is `com.danglifestyle.app.voip`. Dev is
    `com.danglifestyle.dev.voip`. Preview is `com.danglifestyle.preview.voip`.
  - `apns-priority: 10`
- **Payload:** the keys go at the **top level** of the payload, not under `data`:
  - `callId`: **must be a UUID string.** CallKit identifies the call by this UUID. If the
    value is not a UUID, the app generates a different one and answering opens the call with
    the wrong id.
  - `channelId`
  - `callKind`: `"audio"` or `"video"`
  - `callerName`: at most 60 characters

**Rules**

- Send one VoIP push per incoming call, to the same recipients as `call.incoming`.
- A member with no `voipToken` gets the FCM `call.incoming` push as described in sections 3 and
  4, with no ringtone and no ring screen while the app is closed.
- If APNs returns `410 Unregistered` for a `voipToken`, remove that token.
- When the caller cancels, the server sends `call.cancelled` so the app can end the CallKit call.
  The app does not act on `call.cancelled` yet (see the status table).
- A decline in CallKit is not reported to the server yet. Until it is, a declined call still
  rings on other devices until the timeout in section 5.4.

### 5.4 Ringing timeout

The app stops ringing after 45 seconds on its own. The server should end calls that
nobody has joined after 60 seconds and send `call.missed`. The two timeouts stay close, so
the app and server agree.

## 6. Preferences **[swagger change]**

`UpdateNotificationPreferencesDto` gets two new switches (both on by default):

| Field | Meaning |
| --- | --- |
| `calls` | Incoming and missed call pushes (`call.incoming`, `call.missed`, `call.cancelled`) |
| `messages` | Chat message pushes (`message`) |

Rules:

- A switch that is off sends no push of that type. The bell notification is still stored.
- Safety, account and payment notices always send, as they do today.
- `GET /notifications/preferences` returns both fields.

## 7. Bell notifications and deep links

The app reads `route` from push data. Bell notifications store a `deepLink` such as
`/events/<id>`. Either:

- the server converts `deepLink` into an app route before sending, or
- the server sends `deepLink` as-is and the app maps it with the same rules as
  `routeForNotification` in `src/lib/notificationRoute.ts`.

**Decision:** the server sends `deepLink` as the API path (for example `/events/<id>`), and
the app maps it to a screen with `routeForNotification` in `src/lib/notificationRoute.ts`.
The server does not need to know the app's screen paths. A push's `route` is still used when
`deepLink` does not map.

## 8. Security and abuse

- Send calls only to members of the chat. Never to users who blocked the caller or are
  suspended.
- Rate-limit call starts per user (for example, 10 per minute). Refuse the call with 429.
- Do not include message text in `call.*` pushes.
- Never log tokens or push payloads that contain names beyond the display name.

## 9. Acceptance criteria

1. Registering the same token twice returns success and leaves one row.
2. A token rejected by FCM is removed from storage within one send attempt.
3. Starting a video call sends one `call.incoming` with `callKind: "video"` to each other
   member and none to the caller.
4. Starting a call twice while one is active sends no second push.
5. A call nobody joins sends `call.missed` after 60 seconds.
6. With `calls` off, no `call.*` push is sent to that user, and the bell notification is
   still stored.
7. A push sent to a dev token is never delivered through the production Firebase app.
8. Sign-out removes the device token, and that device gets no pushes for the old account.
9. A `live.incoming` push for a space, event or learning session rings the member, and
   Join opens the matching room (section 10).
10. A `live.reminder` push opens the room when tapped.
11. A member whose device has a `voipToken` receives one VoIP push per incoming call, with
    `callId` as a UUID. The iPhone shows the CallKit call screen with the app closed.
12. Answering that CallKit call opens the call screen in join mode with the same `callId`.
13. A VoIP push to a device whose `voipToken` APNs rejects with `410` removes that token.

## 10. Live rooms: spaces, events and learning

Three kinds of live room share one push format. The app rings for a room that has started
and shows a notification for reminders and endings.

| `type` | Sent when | Recipients | Behaviour in the app |
| --- | --- | --- | --- |
| `live.incoming` | A live room, event livestream or learning session starts | Its members or attendees who can join now | Full-screen ring with the ringtone. Join opens the room. |
| `live.reminder` | A host sends a reminder for a scheduled room | People who asked to be reminded | Notification. Tap opens the room. |
| `live.ended` | A room ends and the host chose to notify | People who joined | Notification. Tap opens the room. |

Data keys (all strings):

| Key | Required | Value |
| --- | --- | --- |
| `type` | yes | one of the types above |
| `liveKind` | yes | `space`, `event` or `learning` |
| `liveId` | yes | the live room id (space), event id (event), or **lesson id** (learning) |
| `spaceId` | for `space` | the space the room belongs to |
| `title` | yes | room, event or session name, at most 80 characters |
| `hostName` | yes | display name of the host, at most 60 characters |

Where each kind comes from:

- **Space live room:** `POST /spaces/{id}/live-rooms` (start now), or `POST
  /admin/spaces/{spaceId}/live-rooms/{id}/publish`. Send `live.incoming` to space members
  who have the `events` switch on.
- **Reminder:** `POST /admin/spaces/{spaceId}/live-rooms/{id}/remind`. Send `live.reminder`
  to everyone who tapped "Remind me".
- **Learning session:** `POST /admin/learning/live-sessions/{sessionId}/start` or
  `PATCH /learning/lessons/{id}/live/start`. Send `live.incoming` to enrolled learners. Set
  `liveId` to the lesson id, because the app opens the session by lesson id.
- **Event room:** an event room opens at its scheduled time, when members call
  `POST /events/:id/join-token`. Send `live.incoming` when the room actually starts, which is
  when Daily's "meeting started" webhook arrives for that room. Don't send it from the
  join-token call itself. Send it once per room start. Set `liveId` to the event id and
  `title` to the event name.

Rules:

- Send `live.incoming` once per start. Restarting a room that is already live sends nothing.
- Respect the `events` switch for spaces and events. Learning sessions use the same switch.
- A cancelled session or room sends a notification (`live.ended`) only to people who were
  sent `live.incoming` or `live.reminder`.
- Delivery settings are the same as for calls (section 3). Use high priority for
  `live.incoming` only.

Example:

```json
{
  "data": {
    "type": "live.incoming",
    "liveKind": "space",
    "liveId": "evt_789",
    "spaceId": "spc_12",
    "title": "Friday prayer circle",
    "hostName": "Amina"
  }
}
```

## 11. Open questions

- On iPhone, should a member with a `voipToken` get only the VoIP push, or both the VoIP push
  and the FCM `call.incoming`? Sending both rings twice unless the app ignores the second one.
  The app does not check for duplicates yet. Recommended: VoIP only, with FCM as the fallback
  when there is no `voipToken`.
- How should a decline reach the server, so the call stops ringing on the other devices? A new
  endpoint, or `DELETE /chat/{channelId}/call` with a reason?
- Should `call.incoming` also reach members who are already in a different call?
- Should group chats ring every member, or only the people who were @mentioned?
- Who owns the Firebase service account and the APNs key, and where are they stored?
