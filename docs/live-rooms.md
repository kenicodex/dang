Written for: a JavaScript developer on any front-end framework (React, Vue, Svelte, Angular, Solid, React Native, etc.) who will build or maintain the Spaces live room and the Event live room from start to finish.

# Live Rooms: Implementation Guide

This guide describes two live rooms:

1. **Spaces live room**: a live room hosted inside a Space (community). Created by a moderator or owner, joined by members, and closed by the host.
2. **Event live room**: the live room for a ticketed or RSVP'd event (`type: LIVE_ROOM`). Members join from the event page.

Both rooms run on **Daily**. The server returns a `roomUrl` and a `token`; the client joins with them. The client never creates Daily rooms itself.

The SDK is `@daily-co/daily-js` on the web. Native apps use `@daily-co/react-native-daily-js`, which has the same call API. Examples below use the web SDK. Framework-specific code is kept out of the core logic so you can wrap it in your framework's state and lifecycle tools.

The core promise: **a member who joins stays in the room until the room is ended** (by the host, for Spaces) or until the event's room is closed. Leaving removes only that member, never the room.

---

## 1. Architecture

Split each room into three layers. Keep the framework out of the first two.

| Layer | Responsibility | Framework-specific? |
|---|---|---|
| **API client** | Calls to start, join, end, hand, and list rooms. Returns plain objects. | No |
| **Call controller** | Owns the Daily call object: join, leave, events, mic, camera, chat, hands, reactions. Exposes a plain state snapshot and subscribe/unsubscribe. | No |
| **UI** | Renders the snapshot. Creates the controller on mount and destroys it on unmount. Maps UI events to controller methods. | Yes |

Put the controller in one module, shared by both rooms. Do not duplicate the call logic per room. The Spaces room and the Event room differ only in how they get the session and which buttons they show.

```
UI component  ──subscribe──▶  CallController  ──▶  Daily call object
     │                              ▲
     └──── API client (join, end) ──┘  (session: roomUrl, token, isHost)
```

---

## 2. Concepts and states

### 2.1 Roles

| Role | Who | Can |
|---|---|---|
| Host | Spaces: the moderator or owner who started it. Events: the event host (`isHost` in the join response) | Start and end the room, mute any member, invite speakers, move speakers to listeners |
| Speaker | Anyone allowed to send audio (Daily `permissions.canSend` includes `'audio'`) | Unmute and talk |
| Listener | Everyone else | Listen, chat, react, raise a hand |

Derive the role from Daily's participant data, not from a local flag. Audio send permission defines speaker vs. listener. The host is the room owner, or the `isHost` value from your join response.

### 2.2 Room lifecycle

```
 scheduled ──start──▶ live ──host ends (or room closed)──▶ ended
     │                  ▲
     │                  │ join / leave (any number of times)
     └─cancel──▶ cancelled
```

- **scheduled**: exists on the server with a start time. No Daily call exists yet.
- **live**: the host has started it. Members can join. Joining is repeatable.
- **ended**: the host ended it, or the room closed. Every connected member is removed.
- **cancelled**: a scheduled room that never started (Spaces only).

**The rule:** a member's leave is local. The room's end is global. Keep the two apart:

- **Member leaves:** set `leaving = true` **before** calling `call.leave()`, so the `left-meeting` handler does not treat it as an end. Then navigate away.
- **Room ends for everyone** (`left-meeting` fired while `leaving` is false): show the "This live room has ended" state.

### 2.3 "Until they end the live room" in practice

- A member who joins stays connected until they leave or the room ends. Do not auto-leave on timers or on tab or app switch (see §6.5).
- Only the **host** can end the room for everyone. For Spaces, this is `POST /spaces/:id/live-rooms/:eventId/end`.
- If the host leaves without ending, the room **stays live** for the others. Do not auto-end it on host leave unless the product decides so (§9).

---

## 3. Backend contract

Items marked **(confirmed)** are in the current client. Items marked **(proposed)** are needed and not built yet. Confirm response shapes with the backend before you ship.

### 3.1 Spaces live room

| Action | Method and path | Request | Response | Status |
|---|---|---|---|---|
| Start or schedule | `POST /spaces/:id/live-rooms` | `title`, `startsAt?`, `durationMinutes?`, `timezone?`, `recordSession?`, `speakerIds?`, `notifyMembers?` | Object with `id` (shape not published) | confirmed |
| List rooms | `GET /spaces/:id/meetings?tab=…` | `tab?` | Array of rooms | confirmed |
| Join | `POST /spaces/:id/meetings/:eventId/join` | none | `{ roomUrl, token, isHost }` | confirmed |
| End for everyone | `POST /spaces/:id/live-rooms/:eventId/end` | none | 2xx | confirmed (host only) |
| Cancel scheduled | `POST /spaces/:id/live-rooms/:eventId/cancel` | `reason?` | 2xx | confirmed |
| Raise hand | `POST /spaces/:id/live-rooms/:eventId/hand` | none | 2xx | confirmed |
| Lower hand | `DELETE /spaces/:id/live-rooms/:eventId/hand` | none | 2xx | confirmed |
| List raised hands | `GET /spaces/:id/live-rooms/:eventId/hands` | none | Array | confirmed (moderators) |
| Invite speaker, move speaker to listener, remind me, recording | See the Spaces service file | | | confirmed. Check the exact paths there. |

The `join` response and the room object are partly guessed. Confirm the fields first.

### 3.2 Event live room

| Action | Method and path | Response | Status |
|---|---|---|---|
| Event detail | `GET /events/:id` | Must include `hasLiveRoom`, `participants`, host, start and end times | confirmed |
| Join | `POST /events/:id/join-token` | `{ token, roomUrl, isHost }`. Only for members with access (RSVP or ticket). | confirmed |
| Start the room | Created with the event (`type: LIVE_ROOM`) | | No client call to start it |
| End the room | `POST /events/:id/live-room/end` | 2xx | **proposed**, host only (§9) |
| Recording | Recording view endpoint | | confirmed |

**Gap:** the event room has no start or end endpoint in the client. Decide the end rule before you build (§9).

### 3.3 Errors

Show the API's message when the error carries one. Otherwise show a fallback. Keep the existing copy:

- Join failed: "Couldn't join this live room." (Spaces) or "Couldn't join the livestream." (Events)
- End failed: "Couldn't end the room."
- SDK missing: "Live rooms need the latest version of the app. Please update."

---

## 4. Build it step by step

### Step 1. Load the Daily SDK

Load Daily lazily and check for it before you create a call object. In a web build, import `@daily-co/daily-js`. In a native build, the module can be missing from an old binary or from an Expo-style dev client. Show the "update the app" message in that case.

```js
let DailyModule = null
export async function loadDaily() {
  if (DailyModule) return DailyModule
  try {
    DailyModule = (await import('@daily-co/daily-js')).default
  } catch {
    return null
  }
  return DailyModule
}
```

Use `@daily-co/react-native-daily-js` in place of the web import in a React Native project.

### Step 2. Create the room (Spaces only)

1. Only moderators or owners see the create form. Others see "Only moderators can start a live room."
2. Submit `startLiveRoom({ id, title, startsAt? })`. "Start now" sends no `startsAt`. "Schedule" sends an ISO string that must be in the future.
3. On success, navigate to the room with the new `id`. For a scheduled room, go back and show a toast.

### Step 3. Get a session and join

**Spaces:**

1. Call `joinMeeting(spaceId, eventId)` to get `session`.
2. Set `isHost = session.isHost`.
3. Create the controller and register event handlers (Step 4).
4. Join with the session.

**Events:**

1. The waiting room shows a countdown and the participants. The join button calls `createJoinToken(eventId)`.
2. On success, store `session = { roomUrl, token, isHost }` and switch to the live view.
3. The controller joins with the session.

Create the call object with `audioSource: true` and `videoSource: true`, even for listeners. Daily refuses to unmute a call created with `audioSource: false`, so an invited speaker could never turn the mic on. Listeners still join muted.

```js
const call = Daily.createCallObject({ audioSource: true, videoSource: true })
await call.join({
  url: session.roomUrl,
  token: session.token,
  startVideoOff: true,
  startAudioOff: !session.isHost, // host starts unmuted, members start muted
})
```

Register the handlers before `join`, so you don't miss the first events.

### Step 4. Register event handlers

Register them once, in the controller.

| Daily event | Handler | Purpose |
|---|---|---|
| `joined-meeting` | `sync()`, set `connected = true` | Hide the connecting state |
| `participant-joined`, `participant-updated`, `participant-left` | `sync()` | Rebuild members, hands, mic state |
| `left-meeting` | If `leaving` is false, mark the room **ended** | Show "This live room has ended" |
| `app-message` | Route by `kind` or `type` (§5) | Chat, reactions, mute commands |
| `error` | Show `errorMsg` | Dropped connections |

`sync()` reads `call.participants()` and derives:

- `members`: name, mic state, video track, hand state, role
- `raisedIds`: from `userData.handRaised`
- `micOn` and `canSpeak` for the local participant

Call `sync()` on every participant event. Do not keep a second copy of participant state.

### Step 5. In-room controls

| Control | Call | Who |
|---|---|---|
| Mic | `call.setLocalAudio(on)`. Ask for microphone permission first. | Speakers and host. Listeners raise a hand. |
| Camera | `call.setLocalVideo(on)` | Joined members (check room policy) |
| Hand | `call.setUserData({ handRaised: on })` | Listeners; speakers can toggle too |
| Chat | `call.sendAppMessage({ kind: 'chat', id, text, authorName, sentAt, audience: 'everyone' }, '*')`. Add the line to your own list locally. | Joined members |
| Reaction | `call.sendAppMessage({ kind: 'reaction', id, emoji, authorName, sentAt, audience: 'everyone' }, '*')`. Show it floating; do not add it to chat. | Joined members |
| Mute a member | Host: `call.updateParticipant(id, { setAudio: false })`. In Spaces, also send `{ type: 'mute', target, muted }` so the member sees a message. | Host |
| Screen share | `call.startScreenShare()` and `call.stopScreenShare()`. Needs native support on mobile. | Host and speakers |

Daily does not send a message back to its sender. Add your own chat line when you send it.

### Step 6. Leave and end

**Leave (any member, including the host):**

```js
controller.leaving = true
await call.leave().catch(() => {})
navigateAway() // the room keeps running for everyone else
```

**End for everyone (host only, Spaces):** call the server first, and leave Daily only after it confirms.

```js
try {
  await api.endLiveRoom(spaceId, eventId)
  controller.leaving = true
  await call.leave().catch(() => {})
  navigateAway()
} catch (err) {
  showToast(err.message ?? "Couldn't end the room.", 'error')
  // the host stays in the room
}
```

**Remote end (members):** when the host ends the room, Daily fires `left-meeting` on every member's device while `leaving` is false. Show the ended state ("Back to space" for Spaces, "Session ended" for Events). Do not auto-rejoin.

### Step 7. Clean up

Destroy the call object whenever the UI unmounts or the session changes:

```js
function destroy() {
  controller.leaving = true
  call.destroy().catch(() => {})
  call = null
}
```

Calling `destroy()` on unmount is required. Otherwise the member stays counted in the room on the server.

---

## 5. In-room messages (wire format)

All in-room messaging uses Daily `app-message` through `sendAppMessage(data, '*')`. Messages are **not stored**: someone who joins late does not see earlier chat.

| `kind` | Fields | Used for |
|---|---|---|
| `chat` | `id`, `text`, `authorName`, `sentAt`, `audience: 'everyone'` | Chat line |
| `reaction` | `id`, `emoji`, `authorName`, `sentAt`, `audience: 'everyone'` | Floating emoji. Never added to chat. |
| `type: 'mute'` | `target`, `muted` | Host mutes a member (Spaces) |

Accept the two older shapes in your parser until all clients send the new one:

- `{ type: 'chat', id, text, name }`
- `{ event: 'chat-msg', message, name, date }`

Parser sketch:

```js
export function parseChatLine(raw, fromId) {
  if (!raw || typeof raw !== 'object') return null
  let text, id, name = raw.name
  if (raw.kind === 'chat' || raw.type === 'chat') {
    text = raw.text; id = raw.id
    if (typeof raw.authorName === 'string') name = raw.authorName
  } else if (raw.event === 'chat-msg') {
    text = raw.message
    id = `${fromId ?? 'anon'}-${raw.date ?? Date.now()}`
  } else {
    return null
  }
  if (typeof text !== 'string' || !text.trim()) return null
  return {
    id: id || `${Date.now()}-${Math.random()}`,
    name: typeof name === 'string' && name.trim() ? name : 'Member',
    text,
  }
}
```

**Hands are not messages.** They live in each participant's `userData.handRaised`. Read them in `sync()`.

The web and native clients use the same `kind: 'chat'` and `kind: 'reaction'` shapes. Check the web-side contract before you change any field name.

---

## 6. Edge cases

1. **Reconnect.** Daily can drop the connection. Show the `error` message and let the member join again. The join endpoint must be safe to call twice.
2. **Rejoin after leaving.** A member can join again while the room is live. Each new join creates a new call object.
3. **Room ended while away.** Joining an ended room returns an error. Show the error and the ended state, not a blank screen.
4. **Host leaves without ending.** The room continues. Do not promote a new host unless the backend does.
5. **Background or tab switch.** Do not leave the call automatically. Pick one behavior and document it: keep audio running in the background (needs native background-audio support), or leave and offer a rejoin. Default: leave and offer rejoin, unless the product says otherwise.
6. **Mic permission denied.** Show "Microphone access is off. Allow it in Settings to speak." Do not change local state.
7. **Speaker removed.** The host moves a speaker to listener. Daily turns off their audio. Update local state on the next `participant-updated`.
8. **Empty states.** No participants, no chat, no raised hands: each needs its own copy.
9. **Many participants.** Show the spotlighted member on stage and the rest in a grid. Keep the list virtualized.
10. **Scheduled room opened early.** Show a countdown. Do not call join until the room is live.

---

## 7. Testing

**Automated**

- `parseChatLine()`: all three message shapes, plus `null` and empty text.
- Role derivation: `canSend` as `true`, as a set containing `'audio'`, and missing.
- Ended vs. left: `left-meeting` with `leaving = true` must not show the ended state.
- End failure: if `endLiveRoom` fails, the controller must not call `call.leave()`.

**Manual, on a real build (on mobile, a native dev build, not an Expo Go-style shell)** — use two devices, or one device plus the web client:

1. Host starts a room. Host is unmuted; members start muted.
2. A member joins. The member list updates on both devices.
3. A member sends chat. The host sees it. The sender sees it once, with no duplicate.
4. A reaction floats on all devices and does not appear in chat.
5. A member raises a hand. The host sees the badge. Lowering it clears the badge.
6. Host invites a speaker. The speaker can unmute. A listener cannot unmute before the invite.
7. A member leaves. The room continues for the host and the others.
8. Host ends the room. Every member sees the ended state. A new join fails.
9. Host loses the network mid-room. On reconnect, the view shows the current state.
10. Join an ended room. You get an error, not a blank screen.
11. Event room: join from the waiting room after the countdown. Confirm the host role comes from the join response.

---

## 8. Definition of done

- [ ] A member can join and stays in until they leave or the room ends.
- [ ] A member leaving never ends the room for others.
- [ ] Only the host can end the room. The server confirms before the client leaves Daily.
- [ ] Every member sees the ended state when the host ends the room.
- [ ] Chat, reactions, hands, and mute work in both rooms using the format in §5.
- [ ] The call object is destroyed on unmount and on leave.
- [ ] Join and end errors show the message from the API. No silent failures.
- [ ] The app shows a clear message when the Daily SDK is missing.
- [ ] The manual test list in §7 passes on a real build.

---

## 9. Open questions (decide before building the event room end flow)

1. **How does an event room end?** There is no start or end endpoint in the client. Proposed: `POST /events/:id/live-room/end` (host only), plus an automatic end at `endsAt`. Confirm with the backend.
2. **Does the host leaving end a Spaces room?** Current behavior: no. Confirm.
3. **Can listeners turn on camera?** Current code allows it. Confirm the product rule.
4. **Background behavior** (§6.5): leave, or keep audio running?
5. **Are the Spaces join response and room object final?** Several fields are guesses.
6. **Recording:** who can see it after the room ends, and does it apply to both rooms?

---

## 10. Reference implementation in this repo

These paths are for the current React Native app. Use them as a reference, not as the only option.

| Piece | File |
|---|---|
| Call logic for events (controller-style hook) | `src/lib/eventCall.ts` |
| Daily loader | `src/lib/daily.ts` |
| Create or schedule a Spaces room | `src/app/(circles)/[id]/live/new.tsx` |
| Spaces room screen (self-contained, duplicates much of `eventCall.ts`) | `src/app/(circles)/[id]/live/[eventId].tsx` |
| Event room screen | `src/app/(events)/[id]/room.tsx` |
| Event waiting room | `src/components/events/EventWaitingRoom.tsx` |
| Spaces API | `src/api/services/spaces.service.ts`, `src/api/hooks/spaces.hooks.ts` |
| Events API | `src/api/services/events.service.ts`, `src/api/hooks/events.hooks.ts` |
| Web-side message contract | `src/app/(events)/chat-call.md` |

**Refactor note:** the Spaces screen duplicates much of `eventCall.ts`. Extract a single controller and reuse it in both rooms, instead of adding a third copy of the call logic.
