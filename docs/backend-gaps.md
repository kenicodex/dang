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

## 2. Profile posts query parameter (resolved)

`GET /posts/user/{userId}` accepts `tab=posts|replies|media` and it is in the spec. The app's Posts and Media tabs are correct. Remaining check: confirm the `media` tab returns posts that have `mediaUrl` set.

## 3. Existing endpoints: payload and response gaps

These endpoints exist in the app, but what the app sends or reads does not match what the UI collects or shows.

### 3.1 Sign-up: `POST /auth/register`

Source: `src/app/(onboarding)/plan.tsx` (`handleContinue`), type `RegisterRequest` in `src/types/auth.ts`.

- **Sent now:** `email`, `password`, `displayName` (full name, `"First Last"`), `firstName`, `lastName`, `termsVersion`, `phone`, `industry`, `city`, `country`.
- **Accepted by the API but not collected:** `faithTradition`. No onboarding step asks for it yet.
- **Not sent at sign-up:** `runsBusiness` (the business step records yes / not-yet, not a business stage). The API sets it later through `PATCH /users/me/profile`. Sending it would need the user to be signed in, which the email-verify step may not allow yet. Open question for the app.
- **Plan:** chosen later through `/payments/subscriptions`, not at sign-up.
- **Display name:** the API defaults `displayName` to `"First Last"`. The app previously sent the handle there. Fixed. Register has no handle field, so the handle is set through the handle flow.
- **Industry:** a single free-text string. A comma-joined value (for example `"Career, Money"`) is stored as sent.

### 3.2 Profile update: `PATCH /users/me/profile`

Source: `src/app/(account)/profile/edit.tsx`, type `UpdateProfileInput` in `src/api/services/users.service.ts`.

- **Sent:** `displayName`, `handle`, `websiteUrl`, `bio`, `city`, `country`, `interests`.
- **Accepted by the API, not yet sent by the app:** `avatarUploadId`, `coverUploadId`, `timezone`, `industry`, `businessStage`, `faithTradition`, `runsBusiness`, `firstName`, `lastName`, `links`, `jobTitle`. The photo can be sent once it is uploaded (see section 4).
- **Phone:** not through this endpoint. Use the phone-change OTP routes (`/auth/phone/change/send-otp`, `/auth/phone/change/verify-otp`).
- **Handle:** the app checks availability with `GET /users/handle/availability` first, and the API rejects duplicates.

### 3.3 Create post: `POST /posts`

Source: `src/app/(community)/create-post.tsx`, service type `CreatePostInput` in `src/api/services/posts.service.ts`.

- **Sent:** `spaceId` (optional), `contentType: 'TEXT'`, `body`, `isAnonymous`.
- **Media:** send `mediaUploadIds`, not `mediaUrl`. Upload with `POST /uploads` (purpose `POST_MEDIA`), then `POST /uploads/{id}/confirm`, and pass the upload ids. The composer does not yet have a media picker, so media posts are not wired in the UI.
- **Space:** `spaceId` is optional. Leaving it out posts to the built-in All Sisters space. So the public audience is supported.
- **Stale duplicate type:** `src/types/community.ts` declares another `CreatePostInput` (`channelId`, `content`, `attachments`). `src/services/ConversationService.ts` imports it. That file is legacy and should be removed or migrated.

### 3.4 Post responses: feed, profile, thread

Source: `src/components/community/postAdapters.ts` (`toLegacyPost`), `src/api/services/posts.service.ts` (`Post`).

The API returns these fields on every post. The `Post` type and the adapter now read them:

- `author` (id, role, displayName, handle, avatarUrl). Shown on post cards.
- `replyCount`, `repostCount`, `saveCount`, `viewCount`, `reactionCount`, `reactionCounts`. Likes are `reactionCounts.LIKE`; there is no `likeCount`.
- `myReactions`, `likedByMe`, `savedByMe`, `repostedByMe`, `isPinned`.

"Bookmark" is called **save**: `POST /posts/{id}/save` and `GET /posts/saved`. Wiring the bookmark button to these routes is still open.

The adapter previously hardcoded zeros and `false`. It now uses the API values. Still open: the media field (`mediaUrl`) on responses is not confirmed, and the bookmark button is not yet connected to the save routes.

### 3.5 Profile posts query: `GET /posts/user/{userId}`

Source: `src/app/(account)/profile.tsx`, `src/app/(community)/profile/[id].tsx`.

- The `tab` query parameter (`posts`, `media`) is sent but not in the documented contract. See section 2.
- Reposts come from a separate `/posts/user/{userId}/reposts` call. Confirm the backend returns reposts as posts, not as wrapper objects.

### 3.6 Space application: `POST /spaces/{id}/apply`

Source: `src/components/community/JoinSpaceModal.tsx`, `src/api/services/spaces.service.ts`.

- The body is only `{ acceptGuidelines }`. The API does not support screening questions. Whether to add them is a product decision, not a missing route. The modal should send `acceptGuidelines`.

## 4. Features that do not fetch data (no endpoint yet)

These screens or actions have no backend call. Each needs an API before it can work.

| Feature | Where | Current behaviour |
|---|---|---|
| Profile photo upload | `src/app/(onboarding)/photo.tsx`, `(account)/profile/edit.tsx` | Photo stays on the device. The API accepts `avatarUploadId` on `PATCH /users/me/profile`. Upload with `POST /uploads` using the avatar purpose the API defines (`ImageUploadPurpose` in the app currently has no avatar value, so this needs adding once the purpose name is confirmed), then send the id. Not wired yet. |
| Phone number save | `(account)/profile/edit.tsx` | Not saved. Phone changes use `/auth/phone/change/send-otp` and `/auth/phone/change/verify-otp`, not the profile endpoint. |
| Business stage and plan at sign-up | `(onboarding)/business.tsx`, `plan.tsx` | `runsBusiness` is not sent at sign-up; the API sets it through `PATCH /users/me/profile`. The plan is chosen through `/payments/subscriptions`, not at sign-up. |
| Industry at sign-up | `(onboarding)/field.tsx` | Sent as a comma-joined string. Stored as sent. |
| Full name at sign-up | `(onboarding)/plan.tsx` | Fixed: `displayName` is now the full name. |
| Tester application and feedback | `src/app/(lifestyle)/tester/apply.tsx`, `feedback.tsx`, `src/store/useLifestyleStore.ts` | Outcome is random on the device (`selected`, `pending`, or `rejected`). No endpoint is called. |
| Daily intention | `src/components/home/DailyIntentionSheet.tsx` | Saved only in AsyncStorage (`dang.dailyIntention`). Not sent to the server. |
| Dang Hub trending counts | `src/components/home/DangHub.tsx` | The API gives no member counts, so trending is picked from client data. |
| Joined spaces | `src/store/useCommunityStore.ts` | Seeded with hardcoded IDs (`wealth-building`, `entrepreneurship`, `career-development`). Should come from the server. |
| Plan details and prices | `(onboarding)/plan.tsx` | Dang Leader and Dang Baby benefits and prices are placeholders. Boss is final. |
| Public audience posting | `(community)/create-post.tsx` | Works without a space: leaving `spaceId` out posts to All Sisters. |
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
