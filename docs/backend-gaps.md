# Backend gaps: endpoints and features the app needs

Written for: backend engineers who need to know what the app expects and what is still not connected.

This list was produced by reading `src/api/services/*.service.ts`, the hooks in `src/api/hooks`, and the screens in `src/app` and `src/components`. Server behaviour was not tested. Each item says what the app currently does.

## 1. Endpoints the app calls (backend must exist and match)

Every service method is called from a hook or screen. The backend must provide these paths.

| Area | Method and path | Used by |
|---|---|---|
| Auth | POST `/auth/register`, `/auth/login`, `/auth/logout`, `/auth/token/refresh` | sign-in, sign-up, session restore |
| Auth | POST `/auth/otp/send`, `/auth/otp/verify`, `/auth/email/verify`, `/auth/email/verify/resend`, `/auth/email/change`, `/auth/email/confirm-change` | verify screens, Edit Profile |
| Auth | POST `/auth/phone/change/send-otp`, `/auth/phone/change/verify-otp` | phone change |
| Auth | POST `/auth/password/reset-request`, `/auth/password/reset`; PATCH `/auth/password` | forgot / reset / security |
| Auth | POST `/auth/oauth/google`, `/auth/oauth/apple` | social sign-in |
| Auth | GET `/auth/sessions`; DELETE `/auth/sessions/{id}`; POST `/auth/sessions/revoke-others` | security / sessions |
| Users | GET `/users/me`; PATCH `/users/me/profile`; GET `/users/me/export`; GET `/users/me/blocked` | profile, data export, blocked list |
| Users | GET `/users/{id}`, `/users/{id}/followers`, `/users/{id}/following`, `/users/{id}/groups-in-common` | profiles |
| Users | POST/DELETE `/users/{id}/follow`; POST/DELETE `/users/{id}/block`; POST `/users/{id}/connect`; PATCH `/users/connections/{id}`; GET `/users/connections` | social actions |
| Users | GET `/users/search`, `/users/directory`, `/users/recommendations`, `/users/recent-searches`; DELETE `/users/recent-searches`, `/users/recent-searches/{id}` | search and discovery |
| Users | GET `/users/handle/availability` | handle check |
| Users | POST `/users/me/report-problem`, `/users/me/push-tokens`, `/users/me/onboarding/advance`; DELETE `/users/me` | settings, onboarding, delete account |
| Posts | GET `/posts/feed`, `/posts/search`, `/posts/{id}/thread`, `/posts/user/{userId}`, `/posts/user/{userId}/reposts`, `/posts/mine` | feeds and profiles |
| Posts | POST `/posts`, `/posts/{id}/repost`, `/posts/{id}/report`, `/posts/{id}/reactions`; PATCH `/posts/{id}`; DELETE `/posts/{id}`, `/posts/reposts/{repostId}`, `/posts/{id}/anonymous`, `/posts/{id}/reactions/{type}` | create, react, edit, delete |
| Posts | PATCH `/posts/{id}/approve`, `/reject`, `/pin`, `/unpin`, `/unmask` | moderation |
| Spaces | GET `/spaces`, `/spaces/{id}`, `/spaces/{id}/members`, `/spaces/{id}/applications`; POST `/spaces`, `/spaces/{id}/join`, `/spaces/{id}/apply`, `/spaces/{id}/invite`; PATCH `/spaces/{id}`, `/spaces/{id}/members/{memberId}/role`, `/spaces/{id}/applications/{memberId}/approve`, `/reject`; DELETE `/spaces/{id}/members/me` | communities |
| Threads | POST `/threads` | chat |
| Circles | GET `/circles`, `/circles/{id}/members` | circles |
| Channels | GET `/channels` | channels |
| Events | GET `/events` | events |
| Learning | GET `/courses`, `/live-sessions` | learning |
| Streaks | GET `/streaks/me` | home streak |
| Billing | GET `/subscription`, `/tiers`, `/invoices` | subscriptions |
| Search | GET `/search` | global search |

Action: confirm each path exists, accepts the query parameters the app sends, and returns the shape `toCursorPage`, `toArray`, or `toObject` expects.

## 2. Known open question: profile posts query parameter

`src/app/(account)/profile.tsx` and `src/app/(community)/profile/[id].tsx` call `GET /posts/user/{userId}` with a `tab` query parameter (`posts`, `media`). The backend may not accept `tab`. If it does not, the Posts and Media tabs show empty. The user-facing symptom and server response are still unverified.

## 3. Existing endpoints: payload and response gaps

These endpoints exist in the app, but what the app sends or reads does not match what the UI collects or shows.

### 3.1 Sign-up: `POST /auth/register`

Source: `src/app/(onboarding)/plan.tsx` (`handleContinue`), type `RegisterRequest` in `src/types/auth.ts`.

- **Sent:** `email`, `password`, `displayName` (set to the handle, not the full name), `firstName`, `lastName`, `termsVersion`, `phone`, `industry`.
- **Collected but not sent:** `country` and `city` from the location step, `businessStage` from the business step (`runsBusiness`), and the chosen plan.
- **Contract conflict:** `RegisterRequest.displayName` is documented as "Full name as entered, 'First Last'", but the app now sends the handle. The backend must decide which one it stores as the display name, and the type comment should match.
- **Industry:** sent as a comma-joined string (for example `"Career, Money"`). The backend must accept or split it.

### 3.2 Profile update: `PATCH /users/me/profile`

Source: `src/app/(account)/profile/edit.tsx`, type `UpdateProfileInput` in `src/api/services/users.service.ts`.

- **Sent:** `displayName`, `handle`, `websiteUrl`, `bio`, `city`, `country`, `interests`.
- **Not sent, but the UI has the field:** phone number (country code plus number), and the profile photo. Photo has no upload endpoint at all (see section 4).
- **Not in the update type, but on the profile model:** `timezone`, `coverImageUrl`, `industry`, `businessStage`, `faithTradition`. The sign-up flow collects industry and business stage, so the backend should decide whether they can be edited later.
- **Handle:** sent in the same payload as the display name. The backend must reject duplicates; the app checks availability first with `GET /users/handle/availability`.

### 3.3 Create post: `POST /posts`

Source: `src/app/(community)/create-post.tsx`, service type `CreatePostInput` in `src/api/services/posts.service.ts`.

- **Sent:** `spaceId`, `contentType: 'TEXT'`, `body`, `isAnonymous`.
- **Never sent:** `mediaUrl`. The composer has no image or video upload, so media posts are impossible until an upload endpoint exists.
- **Space required:** the "All Sisters" audience is not a real space, so it cannot be posted to. Decide whether the backend should accept a null space for public posts.
- **Stale duplicate type:** `src/types/community.ts` also declares `CreatePostInput` with `channelId`, `content`, and `attachments`. It uses different field names. Check whether anything still imports it and remove it if not.

### 3.4 Post responses: feed, profile, thread

Source: `src/components/community/postAdapters.ts` (`toLegacyPost`), `src/api/services/posts.service.ts` (`Post`).

The service `Post` type has only `spaceId`, `parentId`, `authorId`, `contentType`, `body`, `mediaUrl`, `isAnonymous`, `isGated`, `moderationStatus`. The adapter needs more, and it currently hardcodes the missing values:

- **Engagement counts are always zero.** `likeCount`, `replyCount`, and `repostCount` are set to `0` in the adapter, so the UI never shows counts from the API.
- **`isPinned` is always false.** The API does not return pin state on posts.
- **`hasBookmarked` is always false.** No bookmark endpoint exists in the service list.
- **Author details are missing.** The adapter maps only `authorId`. Names, handles, and avatars are not in the `Post` type, so post cards cannot show who wrote a post unless the backend includes an author object.
- **Likes:** `hasLiked` comes from a client-side set (`likedIds`), not from the server. Likes sent with `POST /posts/{id}/reactions` are not reflected on reload unless the feed returns each viewer's reactions.
- **Attachments:** `attachmentsFor(post)` reads `mediaUrl`, but the backend response shape for media is not confirmed.

Action: return `author` (id, displayName, handle, avatarUrl), `likeCount`, `replyCount`, `repostCount`, `hasLiked`, `hasBookmarked`, `isPinned`, and `createdAt`/`updatedAt` on every post response. Confirm the exact field names with the backend.

### 3.5 Profile posts query: `GET /posts/user/{userId}`

Source: `src/app/(account)/profile.tsx`, `src/app/(community)/profile/[id].tsx`.

- The `tab` query parameter (`posts`, `media`) is sent but not in the documented contract. See section 2.
- Reposts come from a separate `/posts/user/{userId}/reposts` call. Confirm the backend returns reposts as posts, not as wrapper objects.

### 3.6 Space application: `POST /spaces/{id}/apply`

Source: `src/components/community/JoinSpaceModal.tsx`, `src/api/services/spaces.service.ts`.

- The apply call sends no body. The modal collects no answers or reason, so the backend cannot ask screening questions. Decide whether it needs them.

## 4. Features that do not fetch data (no endpoint yet)

These screens or actions have no backend call. Each needs an API before it can work.

| Feature | Where | Current behaviour |
|---|---|---|
| Profile photo upload | `src/app/(onboarding)/photo.tsx`, `(account)/profile/edit.tsx` | Photo stays on the device. No upload endpoint exists. |
| Phone number save | `(account)/profile/edit.tsx` | Phone is shown and changed in the UI but not saved. `PATCH /users/me/profile` has no phone field. |
| Business stage and plan at sign-up | `(onboarding)/business.tsx`, `plan.tsx` | `runsBusiness` and the chosen plan are not sent. `businessStage` exists in the register type but is not populated. |
| Industry at sign-up | `(onboarding)/field.tsx` | Sent as a comma-joined string. Backend must accept it. |
| Handle as displayName at sign-up | `(onboarding)/plan.tsx` | `displayName` is set to the handle. Backend must accept it. |
| Tester application and feedback | `src/app/(lifestyle)/tester/apply.tsx`, `feedback.tsx`, `src/store/useLifestyleStore.ts` | Outcome is random on the device (`selected`, `pending`, or `rejected`). No endpoint is called. |
| Daily intention | `src/components/home/DailyIntentionSheet.tsx` | Saved only in AsyncStorage (`dang.dailyIntention`). Not sent to the server. |
| Dang Hub trending counts | `src/components/home/DangHub.tsx` | The API gives no member counts, so trending is picked from client data. |
| Joined spaces | `src/store/useCommunityStore.ts` | Seeded with hardcoded IDs (`wealth-building`, `entrepreneurship`, `career-development`). Should come from the server. |
| Plan details and prices | `(onboarding)/plan.tsx` | Dang Leader and Dang Baby benefits and prices are placeholders. Boss is final. |
| Public audience posting | `(community)/create-post.tsx` | "All Sisters" cannot be posted to because the backend needs a space. |
| Live chat, recordings, discussions | `src/components/learning/RoomChrome.tsx`, `(events)/[id]/room.tsx`, `(events)/[id]/venue.tsx` | Shown with "coming soon" actions. |
| Chat calls, RSVP, reminders, calendar export | `(chat)/calls.tsx`, `(chat)/call/[id].tsx`, `(chat)/session/[id].tsx`, `(chat)/media/[id].tsx` | "Coming soon" actions. |
| Message and attachments in threads | `(chat)/thread/[id].tsx`, `src/components/community/ReplyComposerBar.tsx` | Attachments and camera show "coming soon". |
| Search within screens | `payment-history.tsx`, `manage-subscriptions.tsx`, `(learning)/index.tsx`, `help/index.tsx`, `media/[id].tsx` | Search buttons show "coming soon". |
| Downloads | `(account)/data.tsx` | "Coming soon". |
| Sharing courses, profiles, spaces | `(learning)/course/[id].tsx`, `(account)/profile.tsx`, `(community)/channel/[id].tsx` | "Coming soon". |
| Following members in channels and notifications | `(community)/channel/[id].tsx`, `(tabs)/home/notifications.tsx` | "Coming soon". |
| Card scanning | `src/components/account/PlanChangeSheet.tsx` | "Coming soon". Needs a payment provider flow. |
| Past events list | `(events)/index.tsx` | "Coming soon". |
| Help attachments and help search | `(account)/help/contact.tsx`, `help/index.tsx` | "Coming soon". |
| Onboarding welcome actions | `(onboarding)/welcome.tsx` | "Join first Space" and "Find friends near you" are "coming soon". |

## 5. Screens that still read static mock data

These files import from `*.data.ts` files. Their content is hardcoded, so the screens do not reflect real backend data.

| Data file | Imported by | Notes |
|---|---|---|
| `src/components/support/support.data.ts` | help, contact, request, topic screens | Help topics and requests. Needs a support API. |
| `src/components/account/profile.data.ts` | profile, settings | Interest list and profile sections. Interests should come from the server. |
| `src/components/account/billing.data.ts` | billing sheets (cancel, pause, remove payment) | Billing data should come from `/subscription` and `/invoices`. |
| `src/components/community/spaces.data.ts` | channel, channels, search, space card, join modal | Space list should come from `/spaces`. |
| `src/components/events/events.data.ts` | events list, event card, ticket sheet, my events | Should come from `/events`. |
| `src/components/learning/learning.data.ts` | course list, featured course, index | Should come from `/courses`. |
| `src/components/learning/courseDetail.data.ts` | course detail, modules, enroll modal, overview | Should come from a course detail endpoint. |
| `src/components/learning/liveSession.data.ts` | live room, session list, waiting room | Should come from `/live-sessions`. |
| `src/components/leaderboard/leaderboard.data.ts` | leaderboard row (2 importers) | No leaderboard endpoint in the service list. |
| `src/components/members/members.data.ts` | members (1 importer) | Member directory should come from `/users/directory`. |
| `src/components/chat/chat.data.ts` | chat (1 importer) | Should come from the thread endpoints. |
| `src/components/commerce/lifestyle.data.ts` | lifestyle / drop (1 importer) | No commerce endpoint in the service list. |

Action: decide which of these need endpoints, and whether each endpoint should be added to the services.

## 6. Notes

- The app does not call the endpoints in Section 1 in a way that would break if they were missing, but most screens will show empty or error states.
- Do not add new endpoints from this list without checking the backend contract first.
