# Backend seed data: Spaces, Events, Learning Hub, Private circles, Dang Lifestyle

Written for: backend engineers who need to populate the database so the app's screens can load real data.

How to read this:
- Field names match the TypeScript types in `src/types/` (`events.ts`, `learning.ts`, `circles.ts`, `commerce.ts`, `community.ts`) and the mock data in `src/components/**/*.data.ts`.
- Records marked **(from mock)** are copied from the app's mock data. Records marked **(suggested)** are examples I wrote from the types, because no mock exists yet.
- Dates are ISO 8601 UTC. Money is in minor units only where noted; the app currently shows NGN amounts as whole naira.
- `Auditable` fields (`createdAt`, `updatedAt`, and any `deletedAt` / `createdBy`) are omitted for brevity. Add them on every table.

---

## 1. Spaces

Used by: Spaces tab (`(tabs)/community`), Manage Spaces (`(founder)`), Private circles (`(circles)` reads the same spaces endpoint), member roles, join/apply/invite.

Source: `src/components/community/spaces.data.ts`, `src/api/services/spaces.service.ts`.

### 1.1 `spaces`

```json
{
  "id": "wealth-building",
  "name": "Wealth Building",
  "slug": "wealth-building",
  "emoji": "💰",
  "coverImageUrl": "https://picsum.photos/seed/wealth-building/300/380",
  "category": "Finance",
  "tagline": "Stewardship, abundance, and financial freedom",
  "description": "A space for honest conversations about money — budgeting, investing, and building lasting wealth without shame or judgment.",
  "guidelines": [
    "Be respectful and supportive of fellow builders.",
    "Stay on topic — investing, budgeting, and financial growth.",
    "No spam or unsolicited promotions.",
    "Encourage honest, constructive discussions."
  ],
  "isPrivate": false,
  "memberCount": 5200,
  "pinnedPostIds": [],
  "memberAvatars": ["AM", "BL", "MP", "CR"],
  "lastActivityAt": "2026-08-11T09:00:00Z"
}
```
**(from mock)**. The mock also has `entrepreneurship` (Business, 3900 members) and `career-development` (Networking, 6100 members). Store the moderator as a membership row, not on the space.

Store `category` as one of: `Finance`, `Business`, `Networking`, `Social`. Store `isPrivate` on the space; private spaces need `requiresApproval` (see the circles section) if they accept applications.

### 1.2 `space_members`

```json
{
  "spaceId": "wealth-building",
  "memberId": "mem-amara-johnson",
  "role": "MODERATOR",
  "joinedAt": "2026-06-02T10:15:00Z"
}
```
**(suggested)**. `role` is one of `LEADER`, `MODERATOR`, `MEMBER`, matching `SpaceMemberRole` in the app.

### 1.3 `space_applications`

```json
{
  "id": "app-0001",
  "spaceId": "wealth-building",
  "memberId": "mem-tolu-adeyemi",
  "status": "PENDING",
  "answers": { "Why do you want to join?": "I'm starting a savings habit this year." },
  "createdAt": "2026-08-10T08:42:00Z"
}
```
**(suggested)**. `status`: `PENDING`, `APPROVED`, `REJECTED`.

### 1.4 `space_invites`

```json
{
  "id": "inv-0001",
  "spaceId": "wealth-building",
  "invitedByMemberId": "mem-amara-johnson",
  "invitedMemberId": "mem-chioma-eze",
  "status": "PENDING",
  "sentAt": "2026-08-09T14:00:00Z"
}
```
**(suggested)**.

---

## 2. Events

Used by: Events tab (`(tabs)/events` → `(events)/index`), event detail, RSVP, cancel, venue, calendar, search, live rooms, recordings.

Source: `src/components/events/events.data.ts`, `src/types/events.ts`.

### 2.1 `events`

```json
{
  "id": "wit-summit",
  "title": "Women in Tech Leadership Summit",
  "slug": "women-in-tech-leadership-summit",
  "type": "conference",
  "category": "Tech",
  "isFeatured": true,
  "description": "A full-day summit bringing together women leaders across tech industries to share insights, build connections, and inspire the next generation of female executives. Featuring keynotes, workshops, and curated networking sessions.",
  "coverUrl": "https://picsum.photos/seed/women-in-tech-summit/900/700",
  "month": "JUL",
  "day": "24",
  "date": "Jul 24, 2026",
  "time": "2:00 PM",
  "startTime": "10:00 AM",
  "endTime": "1:00 PM",
  "timezone": "WAT",
  "venue": "Lagos",
  "address": "Landmark Centre, Victoria Island, Lagos",
  "isVirtual": false,
  "attendeeCount": 150,
  "goingLabel": "150+ going",
  "capacity": 200,
  "seatsRemaining": 45,
  "priceLabel": "Free",
  "durationLabel": "3 hrs",
  "host": "TechHer Collectives",
  "tags": ["networking", "tech", "leadership"],
  "agenda": [
    { "time": "9:30 AM", "label": "Registration & Coffee" },
    { "time": "10:00 AM", "label": "Opening Keynote" },
    { "time": "12:30 PM", "label": "Networking Lunch" },
    { "time": "4:30 PM", "label": "Closing Remarks" }
  ],
  "speakers": [
    { "name": "Dr. Ayesha Akeem", "role": "Speaker · TechHer Collective" },
    { "name": "Mary Abiola", "role": "Speaker · TechHer Collective" }
  ],
  "requirements": [
    "Valid ID for in-person check-in",
    "Laptop or device for virtual sessions"
  ],
  "faqs": [
    { "question": "Can I attend with a guest?", "answer": "Plus-ones must register separately." },
    { "question": "What is the refund policy?", "answer": "Full refund up to 48 hours before the event." }
  ]
}
```
**(from mock, trimmed)**. The mock also has `wif-summit` (paid, `priceAmount: 25000`, `processingFee: 1500`, `organizerName`, `venuePhotos`) and `motherhood-circle` (virtual, `isVirtual: true`, `roomUrl`). Keep the full agenda, speakers, and FAQ arrays in the real records.

Notes for the backend:
- `month`, `day`, `date`, `time` are display strings in the mock. Store `startsAt` and `endsAt` as timestamps and derive these, rather than storing them separately. The app needs them as-is for now, so either return them computed or tell the frontend team.
- `type` is one of: `meetup`, `workshop`, `webinar`, `retreat`, `live-room`, `conference`.
- `priceAmount` is in naira. `processingFee` is in naira.

### 2.2 `event_rsvps`

```json
{
  "eventId": "motherhood-circle",
  "memberId": "mem-amara-johnson",
  "status": "yes",
  "plusOnes": 0,
  "dietaryRequirements": null,
  "accessibilityNeeds": null,
  "waitlistPosition": null,
  "rsvpAt": "2026-07-18T16:30:00Z"
}
```
**(suggested)**. `status`: `yes`, `no`, `maybe`. Set `waitlistPosition` only when the event is full.

### 2.3 `event_participants` (for the "going" avatars on the event card)

```json
{
  "eventId": "motherhood-circle",
  "id": "p-taiwo",
  "name": "Taiwo",
  "initials": "TW",
  "color": "#C97A8C",
  "avatarUrl": "https://picsum.photos/seed/taiwo-face/300/300",
  "isHost": false
}
```
**(from mock)**. The mock uses `p-host` for the host (`isHost: true`), so keep `isHost` on this row.

### 2.4 `event_recordings`

```json
{
  "id": "rec-0001",
  "eventId": "wit-summit",
  "title": "Women in Tech Summit 2025 — Keynote",
  "duration": "42m",
  "playbackUrl": "https://cdn.example.com/recordings/wit-2025-keynote.m3u8",
  "thumbnailUrl": "https://picsum.photos/seed/rec-wit-2025/600/340",
  "transcriptUrl": null,
  "isAccessible": true,
  "restrictedTierId": null,
  "viewCount": 318,
  "recordedAt": "2025-07-24T14:00:00Z"
}
```
**(suggested)**.

### 2.5 `live_room_state`

```json
{
  "eventId": "motherhood-circle",
  "isLive": false,
  "isRecording": false,
  "startedAt": null,
  "participantCount": 0,
  "roomToken": null,
  "chatEnabled": true,
  "qaEnabled": false
}
```
**(suggested)**. Participants are served from a separate table or the video provider. Do not store them with the room.

---

## 3. Learning Hub

Used by: Learning Hub (`(learning)/index`), courses (`courses`), course detail, lesson, live sessions, replays, certificate.

Source: `src/components/learning/learning.data.ts`, `courseDetail.data.ts`, `src/types/learning.ts`.

### 3.1 `courses`

```json
{
  "id": "business-with-purpose",
  "title": "Building a Business with Purpose",
  "slug": "business-with-purpose",
  "instructor": "Jemima Olubusayo",
  "instructorAvatarUrl": "https://picsum.photos/seed/jemima-olubusayo/200/200",
  "coverUrl": "https://picsum.photos/seed/business-purpose-hero/900/700",
  "description": "Whether you're looking to strengthen your career, grow your business, deepen your faith, or develop practical life skills, this course is designed to give you guidance you can act on.",
  "category": "business",
  "moduleCount": 17,
  "lessonCount": 111,
  "duration": "38h 11m",
  "studentsCount": 292,
  "whatYouLearn": [
    "Define your God-given business vision",
    "Balance profit and mission",
    "Build ethical business systems",
    "Create a purpose-driven brand"
  ],
  "requirements": [
    "Basic understanding of entrepreneurship",
    "Desire to build with integrity"
  ],
  "hasCertificate": true,
  "tierId": null
}
```
**(from mock, trimmed)**. The mock also has `remote-collaboration`, `design-thinking`, `sustainable-marketing`, `emotional-intelligence`. The app's category labels are `Finances`, `Business`, `Networking`, `Social` (from the hub filter). The type file has `faith`, `wellness`, `career`, `relationships`, `business`, `lifestyle`. Agree on one set before you build the filter.

### 3.2 `course_modules`

```json
{
  "id": "mod-vision",
  "courseId": "business-with-purpose",
  "title": "Discovering Your Business Vision",
  "lessonCount": 15,
  "order": 1
}
```
**(from mock)**.

### 3.3 `lessons`

```json
{
  "id": "lesson-purpose",
  "courseId": "business-with-purpose",
  "moduleId": "mod-vision",
  "title": "Finding Your God-Given Purpose",
  "duration": "9m",
  "type": "video",
  "order": 1,
  "coverUrl": "https://picsum.photos/seed/lesson-purpose/900/600",
  "videoUrl": "https://cdn.example.com/lessons/lesson-purpose.m3u8",
  "readingContent": null,
  "resources": [
    { "id": "res-1", "label": "Purpose worksheet (PDF)", "url": "https://cdn.example.com/res/purpose.pdf" }
  ]
}
```
**(from mock, lesson id and title)**. Store rich text as a list of blocks (`heading`, `paragraph`, `bold`, `list`), matching `ContentBlock` in the app, so the lesson body is not HTML.

### 3.4 `course_progress` (per member)

```json
{
  "memberId": "mem-amara-johnson",
  "courseId": "design-thinking",
  "percentComplete": 64,
  "lessonsCompleted": 4,
  "lessonsTotal": 7,
  "lastCompletedLessonId": "lesson-empathy",
  "lastVisitedAt": "2026-08-10T19:05:00Z",
  "startedAt": "2026-07-01T10:00:00Z",
  "completedAt": null
}
```
**(from mock values for percent and lesson counts)**.

### 3.5 `live_sessions`

```json
{
  "id": "live-0001",
  "title": "Q&A: Budgeting for Entrepreneurs",
  "description": "Bring your questions on cash flow, pricing, and saving for growth.",
  "host": "Adaeze Okonkwo",
  "hostAvatarUrl": "https://picsum.photos/seed/adaeze-okonkwo/200/200",
  "date": "Aug 14, 2026",
  "startTime": "7:00 PM",
  "endTime": "8:00 PM",
  "timezone": "WAT",
  "isVirtual": true,
  "roomUrl": null,
  "participantCount": 0,
  "capacity": 100,
  "isLive": false,
  "tierId": null,
  "category": "business",
  "replayId": null
}
```
**(suggested)**. Store `startsAt` as a timestamp and derive the display date and time. Keep `replayId` set once the replay exists.

### 3.6 `replays`

```json
{
  "id": "replay-0001",
  "title": "Budgeting for Entrepreneurs (replay)",
  "sessionId": "live-0000",
  "sessionDate": "2026-07-30",
  "host": "Adaeze Okonkwo",
  "duration": "58m",
  "playbackUrl": "https://cdn.example.com/replays/replay-0001.m3u8",
  "thumbnailUrl": "https://picsum.photos/seed/replay-0001/600/340",
  "transcriptUrl": null,
  "category": "business",
  "viewCount": 84,
  "tierId": null
}
```
**(suggested)**.

### 3.7 `certificates`

```json
{
  "id": "cert-0001",
  "courseId": "sustainable-marketing",
  "memberId": "mem-amara-johnson",
  "issuedAt": "2026-08-01T12:00:00Z",
  "verificationCode": "DANG-SM-2026-0001"
}
```
**(suggested)**. Issue only when `course_progress.percentComplete` is 100 and `hasCertificate` is true.

---

## 4. Private circles

Used by: Circles list (`(circles)/index`), circle detail (`(circles)/[id]`), members (`[id]/members`), invite (`[id]/invite`).

The app has no circles mock file. The circles screens currently read from the spaces hook, so the simplest path is to make a private circle a row in `spaces` with `isPrivate: true`. The tables below describe the richer shape from `src/types/circles.ts`. Choose one approach with the frontend team before you build.

Source: `src/types/circles.ts`.

### 4.1 `circles`

```json
{
  "id": "circle-sisters-lagos",
  "name": "Lagos Founders Circle",
  "slug": "lagos-founders-circle",
  "emoji": "🌿",
  "description": "A private circle for women building businesses in Lagos. Share wins, ask for intros, and keep each other accountable.",
  "coverUrl": "https://picsum.photos/seed/lagos-founders/900/500",
  "category": "Business",
  "memberCount": 14,
  "isPrivate": true,
  "requiresApproval": true,
  "isLeader": false,
  "memberAvatars": ["AM", "BL", "MP"],
  "theme": "warm",
  "lastActivityAt": "2026-08-11T08:30:00Z"
}
```
**(suggested)**. `isLeader` is per viewer, so compute it in the query and do not store it on the circle.

### 4.2 `circle_members`

```json
{
  "circleId": "circle-sisters-lagos",
  "memberId": "mem-amara-johnson",
  "role": "leader",
  "joinedAt": "2026-06-01T09:00:00Z",
  "invitedBy": null
}
```
**(suggested)**. `role`: `leader`, `moderator`, `member`. Note the app's space roles are uppercase (`LEADER`, `MODERATOR`, `MEMBER`). Pick one casing for the API and map it in the frontend.

### 4.3 `circle_invites`

```json
{
  "id": "cinv-0001",
  "circleId": "circle-sisters-lagos",
  "circleName": "Lagos Founders Circle",
  "email": null,
  "toMemberId": "mem-chioma-eze",
  "invitedByMemberId": "mem-amara-johnson",
  "message": "Come join us. You'd fit right in.",
  "status": "pending",
  "sentAt": "2026-08-10T12:00:00Z",
  "expiresAt": "2026-08-17T12:00:00Z",
  "acceptedAt": null
}
```
**(suggested)**. `status`: `pending`, `accepted`, `declined`, `expired`. Invites by email must also work for people without an account yet.

---

## 5. Dang Lifestyle

Used by: Dang Lifestyle (`(tabs)/home/lifestyle`), drop detail (`(lifestyle)/drop/[id]`), tester application, tester status, tester feedback.

Source: `src/components/commerce/lifestyle.data.ts`, `src/types/commerce.ts`.

### 5.1 `products`

```json
{
  "id": "the-radiance-set",
  "name": "The Radiance Set",
  "slug": "the-radiance-set",
  "description": "A limited three-piece glow ritual — cleanser, serum, and balm. Yours before it hits the public shop.",
  "imageUrl": "https://picsum.photos/seed/radiance-set/900/1100",
  "price": 28000,
  "compareAtPrice": 35000,
  "currency": "NGN",
  "category": "Skincare",
  "tags": ["Limited"],
  "inStock": true,
  "memberDiscountEligible": true,
  "isNewDrop": true
}
```
**(from mock)**. `price` and `compareAtPrice` are whole naira in the mock. Pick a convention (whole naira or kobo) and document it. The app's `formatNaira` expects whole naira.

### 5.2 `drops`

```json
{
  "id": "radiance-set-drop",
  "title": "The Radiance Set",
  "slug": "the-radiance-set",
  "coverUrl": "https://picsum.photos/seed/radiance-set/900/1100",
  "description": "A limited three-piece glow ritual — cleanser, serum, and balm.",
  "memberOnlyStartsAt": "2026-08-09T09:00:00Z",
  "publicStartsAt": "2026-08-12T09:00:00Z",
  "endsAt": "2026-08-19T09:00:00Z",
  "productIds": ["the-radiance-set"],
  "currentPhase": "member-only",
  "totalUnits": 500,
  "reservedForMembers": 300,
  "soldUnits": 120,
  "waitlistCount": 0
}
```
**(from mock, dates adjusted)**. `currentPhase` is computed from the timestamps. Store it only if you need to query by it. Values: `upcoming`, `member-only`, `public`, `ended`.

### 5.3 `drop_registrations` (per member)

```json
{
  "dropId": "radiance-set-drop",
  "memberId": "mem-amara-johnson",
  "registered": true,
  "positionOnWaitlist": null,
  "registeredAt": "2026-08-08T20:00:00Z"
}
```
**(suggested)**.

### 5.4 `tester_applications`

```json
{
  "id": "tapp-0001",
  "dropId": "radiance-set-drop",
  "memberId": "mem-amara-johnson",
  "interests": ["Skincare", "Body care"],
  "skinType": "Combination",
  "deliveryAddress": "12 Admiralty Way, Lekki, Lagos",
  "status": "pending",
  "appliedAt": "2026-08-07T11:00:00Z"
}
```
**(suggested)**. `interests` values from the app: `Skincare`, `Fragrance`, `Body care`, `Hair`. `skinType` values: `Oily`, `Dry`, `Combination`, `Sensitive`, `Normal`. `status`: `pending`, `selected`, `rejected`. Store the delivery address in a protected column.

### 5.5 `tester_invites`

```json
{
  "id": "tinv-0001",
  "dropId": "radiance-set-drop",
  "productIds": ["the-radiance-set"],
  "memberId": "mem-amara-johnson",
  "title": "You've been selected!",
  "message": "Your Radiance Set is on its way. Use your voucher before the public launch.",
  "status": "pending",
  "voucherCode": "RADIANCE-AMARA-01",
  "feedbackSubmitted": false,
  "feedbackDeadline": "2026-08-26T23:59:00Z"
}
```
**(suggested)**. `status`: `pending`, `accepted`, `declined`, `completed`. Issue the voucher only on `selected`.

### 5.6 `tester_feedback`

```json
{
  "id": "tfb-0001",
  "dropId": "radiance-set-drop",
  "memberId": "mem-amara-johnson",
  "rating": 5,
  "wouldBuy": "yes",
  "comment": "The serum sank in fast and my skin felt calm by the next morning."
}
```
**(suggested)**. `wouldBuy`: `yes`, `maybe`, `no`. `rating` is 1 to 5.

---

## Open questions for the backend team

1. Event dates: do you want `startsAt` / `endsAt` timestamps with display strings computed server-side, or the display strings stored?
2. Private circles: a row in `spaces` with `isPrivate: true`, or a separate `circles` table?
3. Money: whole naira or kobo for `products.price`, `events.priceAmount`, and `events.processingFee`?
4. Role casing: `LEADER` / `MODERATOR` / `MEMBER` (spaces) vs `leader` / `moderator` / `member` (circles). Pick one.
5. Course categories: `Finances` / `Business` / `Networking` / `Social` (the hub filter) or `faith` / `wellness` / `career` / `relationships` / `business` / `lifestyle` (the type)? Pick one.
