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
| Call kind in the start body (section 5.1) | **Pending:** the app does not send `kind` yet | Pending | **[swagger change]** |
| `message` push (section 4) | Done: notification on the messages channel. Opens `route` from the data | Pending | n/a |
| `live.incoming` ring (section 10) | Done: ring screen, joins the room | Pending | Exists: start endpoints (event start not found, see open question 4) |
| `live.reminder` and `live.ended` (section 10) | Done: tap opens the room | Pending | Exists: remind and end endpoints |
| Preferences `calls` and `messages` (section 6) | **Pending:** no switch in the app yet | Pending | **[swagger change]** |
| Deep link mapping (section 7) | **Undecided** | Undecided | n/a |

## 1. Background

The mobile app registers an FCM token per device and calls the existing endpoints for
chat calls. It already handles the client side:

- Registers its token with `POST /users/me/push-tokens`.
- Removes it with `DELETE /users/me/push-tokens/{token}` on sign-out.
- Shows an incoming-call screen with a looping ringtone when it receives a
  `call.incoming` push, and opens the call with `mode=join`.

The server has to send the pushes. Without them, calls only ring while the app is open
(via the realtime socket) and never when it is closed.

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
| iOS | `apns.headers["apns-priority"] = "10"`, `apns.payload.aps["content-available"] = 1` for `call.*`. |
| iOS | `apns.headers["apns-push-type"] = "background"` for data-only messages. |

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
    "headers": { "apns-priority": "10", "apns-push-type": "background" },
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

### 5.3 Ringing timeout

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

Pick one. The first option keeps the app simple. Document the choice in this spec.

**Status:** undecided. The app currently reads only `route`, so bell notifications that
carry only a `deepLink` do not open a screen when tapped.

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
- **Event livestream:** the swagger has no "start livestream" operation for events. Confirm
  which endpoint starts it before this is wired (see open question 4).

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

- Should `call.incoming` also reach members who are already in a different call?
- Should group chats ring every member, or only the people who were @mentioned?
- Who owns the Firebase service account and the APNs key, and where are they stored?
- Which endpoint starts an event livestream, so the server can send `live.incoming` for it?
