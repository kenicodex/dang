# App audit: buttons, functionality, responsiveness, speed, accessibility

Written for: the frontend team, to track what was fixed and what is still open.

## How this was checked

| Area | Method | Result |
|---|---|---|
| Buttons | Parsed every `Pressable`, `TouchableOpacity`, `TouchableHighlight`, and `Button` tag in `src/` (multi-line tags included) and checked for `onPress` or a spread of props | 39 with no handler, now fixed. 2 empty handlers left on purpose (backdrop taps) |
| Stub handlers | Searched for `() => {}` and `console.log` | Post action stubs listed below. Debug logs removed |
| Build | `npx expo export --platform web` | Passes. 197 routes exported in about 36 s |
| Types | `npx tsc --noEmit` | 1 error, pre-existing (see below) |
| Lint | `npx eslint src` | 3 errors, 27 warnings, all pre-existing except the one I fixed |
| Accessibility | Counted labels and roles on every interactive element | Labels were almost absent. See below |
| Speed | Route bundle sizes from the web export; counted list rendering patterns | Static proxies only. No runtime timing |
| Responsiveness | Searched for fixed widths, `Dimensions` use, font scaling settings, small touch targets | Static proxies only |

**Not tested:** tapping through the app on a device or simulator, screen readers (VoiceOver, TalkBack), real frame rates and scroll jank, cold start time, network latency, layout across phone and tablet sizes, and visual contrast. These need a device run. Static checks cannot confirm them.

## 1. Buttons: fixed

Before this change, 39 touchable elements had no press handler. Each one now either opens a real screen, runs an existing action, or shows a "coming soon" toast (`src/components/ui/comingSoon.ts`), so no tap looks broken.

**Wired to a real action**
- Help chat, "Yes, the issue is resolved": calls the existing `resolveRequest(id, true)`.
- Lifestyle perk banner: opens the featured drop.
- Community feed bell: opens notifications.
- Community profile "Message": opens new chat.

**Shown "coming soon" (feature not built yet)**
- Account: download (data), attachments and search (help), search (subscriptions and payments), share and more options (profile).
- Chat: add person to call, call back, media search, RSVP and cancel in media, recordings, message and add member on profile, block, reminders, RSVP and calendar in session, attachments in thread.
- Spaces and community: follow and share in a space, more options on a profile, follow back in notifications.
- Events: recordings and discussion in the room, organizer message, past events "See all".
- Learning: share course, course search, onboarding rows.
- Other: card scan (plan change), photo and camera in reply composer, live chat send button.

**Non-interactive rows changed:** none. The onboarding rows still show a chevron, so they show the "coming soon" toast rather than doing nothing.

## 2. Buttons: still open

These are **not fixed** because they need backend wiring or a design decision.

- **Post actions do nothing on these screens:** like, reply, repost, bookmark, and share are passed as empty functions to `PostCard` in:
  - `src/app/(tabs)/home/index.tsx` (5)
  - `src/app/(tabs)/search.tsx` (5)
  - `src/app/(account)/history.tsx` (5)
  - `src/app/(account)/profile.tsx` (10)
  - `src/app/(community)/profile/[id].tsx` (3)
  - `src/app/(community)/feed.tsx` (2)
  - `src/app/(community)/thread/[id].tsx` (1)

  The feed screen already has working mutations (`useAddReactionMutation`, `useRepostMutation`) in `posts.hooks.ts`. Reuse those on the other screens.

- **Intentional empty handlers (leave as is):** `Sheet.tsx` and `DeleteMessageModal.tsx`. Their card uses `onPress={() => {}}` so taps don't pass through to the backdrop.

## 3. Accessibility

**Before:** 2 `accessibilityLabel` props and 2 `accessibilityRole` props in the whole app.

**Now:** 26 labels and 31 roles.

- The shared `Button` sets `accessibilityRole="button"` and uses its title as the label, so every `Button` in the app is labeled.
- All icon-only buttons I edited have labels.

**Still open:** of 379 raw `Pressable`/`Touchable` elements, 354 have no `accessibilityLabel`. Most are icon-only buttons (search, share, more, close, and similar). Each needs a label that says what the control does, for example "Search courses" rather than "Button".

**Other checks not done:**
- Text contrast on the light and dark themes.
- Touch target size. My static scan found about 230 elements sized 20 to 39 points. Many use `hitSlop` to extend the tap area, but the real size needs checking on a device. The usual target is 44 points.
- Screen reader order and focus after opening sheets and modals.

**Good:** no `allowFontScaling={false}`, so the text follows the system font size.

## 4. Speed

Static proxies only. The web export shows the code size per screen, not the runtime speed on a phone.

- Largest routes in the web export are about 60 to 67 KB: sisters, notifications, followers and following, settings, events, calendar.
- 109 files render lists with `.map()` inside a `ScrollView`, which renders every item at once. Only one file uses `FlatList`. The feed, chat, search results, and member lists are the most likely to slow down as data grows. Switch them to `FlatList` (or `FlashList`).

## 5. Responsiveness

Static proxies only.

- No fixed widths of 300 px or more, which is good for phones and tablets.
- Only 5 files use `Dimensions` or `useWindowDimensions`. Layouts that depend on screen width, such as grids, should use the hook.
- 71 places set a font size below 12 px. That is hard to read at default settings.

## 6. Code health

- **Type error (pre-existing):** `src/app/(community)/profile/[id]/spaces.tsx:41`. A `Channel` is passed where a `Space` is expected, because `Channel` has no `type` field. The app runs, but this should be fixed.
- **Lint errors (pre-existing):**
  - `src/app/(community)/create-post.tsx:52`: `setState` called inside an effect.
  - `src/components/commerce/DropCountdown.tsx:24`: impure function called during render (`Date.now()`).
  - `src/hooks/use-color-scheme.web.ts:11`: `setState` called inside an effect.
- **Lint warnings:** 27, mostly unused imports and `Array<T>` style. Run `npx eslint src --fix` for the auto-fixable ones.
- **Debug logging removed:** `console.log` calls in `src/app/(auth)/phone.tsx` and `src/app/(auth)/sign-in.tsx`.

## Files changed in this audit

- New: `src/components/ui/comingSoon.ts`
- Changed shared component: `src/components/ui/Button.tsx` (default role and label)
- Changed in this round: about 33 files (dead-button and label fixes from section 1, plus the shared `Button`, `phone.tsx`, and `sign-in.tsx`). The working tree has 49 modified files in total, including earlier back-button and layout changes.

## Suggested next steps

1. Run the app on a device and tap through each screen. A typical e2e setup (Maestro or Detox) can script this and catch layout problems the static scan cannot.
2. Wire the post actions on the remaining screens to the existing mutations (section 2).
3. Switch long lists to `FlatList` in the feed, chat, search, and member screens.
4. Add labels to the remaining icon-only buttons, starting with navigation and the most-used screens.
5. Fix the type error and the three lint errors.
