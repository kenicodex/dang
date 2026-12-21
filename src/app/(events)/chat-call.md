Written for: the web app developer, who needs to match the mobile app's live-room messages.

## Sync overview

Both apps join the same Daily room (`roomUrl` plus `token` from the event's join-token endpoint). All in-room messaging uses Daily's `app-message` event. Messages aren't stored, so people who join late don't see earlier messages.

## Chat

**Send** (web → phone):

```js
call.sendAppMessage({
  kind: 'chat',
  id: crypto.randomUUID(),        // unique across devices
  text: 'Hello',
  authorName: 'Web host',
  sentAt: '8:21 PM',              // display time string
  audience: 'everyone',
}, '*')
```

**Receive** (phone → web). Listen for this shape:

```js
call.on('app-message', ({ data, fromId }) => {
  if (data?.kind === 'chat') {
    displayChat({ id: data.id, name: data.authorName, text: data.text })
  }
})
```

The phone also accepts two older shapes: `{ type: 'chat', id, text, name }` and `{ event: 'chat-msg', message, name, date }`. The web app only needs the `kind: 'chat'` form.

Daily does not deliver a message back to its sender. Add your own messages to the list locally when you send them, as the phone does.

## Reactions

**Send:**

```js
call.sendAppMessage({
  kind: 'reaction',
  id: crypto.randomUUID(),
  emoji: '👏',                    // the emoji goes in `emoji`, not `text`
  authorName: 'Web host',
  sentAt: '8:21 PM',
  audience: 'everyone',
}, '*')
```

**Receive:** when `data.kind === 'reaction'`, show `data.emoji` floating over the video. Don't add reactions to the chat list.

## Hands

Hands aren't sent as messages. Each participant stores their own state in `userData`:

```js
call.setUserData({ handRaised: true })   // raise
call.setUserData({ handRaised: false })  // drop
```

Show a hand indicator for any participant where `participant.userData?.handRaised` is true. Re-read the list on every `participant-updated`, `participant-joined` and `participant-left` event.

## People on screen

- The phone lists everyone from `call.participants()`, including people with the camera off. Show a tile for each person, with their name and hand/mic state, not only the people with video.
- A person's video is available as `participant.tracks.video.persistentTrack`, and only when `tracks.video.state === 'playable'`.
- Audio and video are off by default for listeners. Only people allowed to send audio can unmute.

## Checklist

1. Join with the same `roomUrl` and token the event's join-token endpoint returns.
2. Listen for `app-message` and handle `kind: 'chat'` and `kind: 'reaction'`.
3. Send with `sendAppMessage(..., '*')`, using the exact field names above.
4. Show hands from `userData.handRaised`, not from messages.
5. Re-render the participant list on participant events.
6. Add your own sent messages locally, because you won't get them back.
