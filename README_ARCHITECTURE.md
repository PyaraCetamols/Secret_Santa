# Secret Santa, Sorted — Backend Architecture Understanding and Integration Plan

This document provides a complete technical overview of **Secret Santa, Sorted**, how the existing React + TypeScript frontend is structured and behaves, and the planned AWS backend architecture, DynamoDB data model, API contracts, matching/repair algorithms, security model, and integration roadmap.

---

## A. Project Summary

### What the Application Does
**Secret Santa, Sorted** is a privacy-first web application that digitises the end-to-end organisation of Secret Santa gift exchanges for friends, families, colleagues, classmates, and distributed groups.

### Problems It Solves
- Replaces manual name-drawing, spreadsheets, and ad-hoc messaging with a structured, auditable workflow.
- Enforces **directed exclusion rules** (e.g., partners or siblings not drawing each other) mathematically rather than relying on manual re-draws.
- Guarantees **strict assignment privacy**: neither participants nor the organiser can view the full giver-to-recipient mapping.
- Handles **post-draw participant withdrawals** safely by repairing affected assignments while preserving unaffected pairings whenever possible.

### Core Features & Lifecycle
1. **Authentication**: Account signup, login, password reset, and session persistence.
2. **Event Creation & Invitations**: Organisers create events with budget range, currency, registration deadline, exchange date, and optional location, generating a shareable invite code/link.
3. **Participant Joining**: Invitees preview event details via `/join/:inviteCode` (or `/join`) and join while registration is open.
4. **Wishlists & Restrictions**: Participants curate event-specific wishlists (with priority and drag-and-drop ordering) and set private directed restrictions (`A blocks B`).
5. **Constraint-Aware Draw**: Once registration is closed and at least 3 active participants are present, the organiser triggers the randomised draw.
6. **Private Reveal & Recipient Wishlist**: Each participant privately reveals their single assigned recipient and views only that recipient's wishlist.
7. **Withdrawal & Repair**: Participants can withdraw before or after the draw; post-draw withdrawals trigger minimal-change assignment repair.
8. **Notifications & Activity Log**: Non-sensitive milestone activity and per-user notifications keep everyone informed without leaking pairings.

---

## B. Frontend Understanding

### Technology Stack (`package.json`)
- **Framework & Language**: React 19 (`^19.1.0`), TypeScript (`~5.8.3`), Vite (`^6.3.5`)
- **Styling**: Tailwind CSS (`^4.1.7` via `@tailwindcss/vite`) across three independent visual themes (`atelier`, `workshop`, `storybook`) switchable via a floating theme switcher
- **Routing**: `react-router-dom` (`^7.6.0`)
- **Forms & Validation**: `react-hook-form` (`^7.56.4`), `zod` (`^3.25.28`), `@hookform/resolvers` (`^5.0.1`)
- **Animation & UI**: `motion` (`^12.12.1`), `lucide-react` (`^0.511.0`), `@dnd-kit/core` + `@dnd-kit/sortable` + `@dnd-kit/utilities`

### Folder Structure
```text
src/
├── app/
│   ├── App.tsx                  # Root app composition
│   ├── providers/               # AuthProvider and theme/direction context
│   └── router.tsx               # Route definitions & RequireAuth guard
├── components/
│   ├── common/                  # DirectionSwitcher, SiteFooters, StateViews (Loading/Error)
│   ├── events/                  # Event cards, dashboards, and join views
│   ├── landing/                 # AtelierLanding, WorkshopLanding, StorybookLanding
│   ├── navigation/              # DirectionShell (headers, clickable logo, popovers, footers)
│   ├── notifications/           # Notification popover & items
│   ├── reveal/                  # Theme-specific reveal animations
│   └── wishlist/                # Drag-and-drop wishlist items & forms
├── hooks/
│   └── useCountdown.ts          # Live countdown timer hook
├── mocks/
│   ├── mockDrawSolver.ts        # MRV backtracking constraint solver
│   ├── mockSeed.ts              # Demo users, events, wishlists, invites
│   └── mockServerDb.ts          # In-memory simulated backend & state transitions
├── pages/
│   ├── LandingPage.tsx
│   ├── LoginPage.tsx
│   ├── SignupPage.tsx
│   ├── DashboardPage.tsx
│   ├── CreateEventPage.tsx
│   ├── JoinEventPage.tsx
│   ├── EventDashboardPage.tsx
│   ├── WishlistPage.tsx
│   ├── DrawPage.tsx
│   └── MyAssignmentPage.tsx
├── services/
│   ├── contracts.ts             # Typed service interfaces (backend boundary)
│   ├── index.ts                 # Service exports & resetDemoEnvironment()
│   ├── authService.ts
│   ├── eventService.ts
│   ├── participantService.ts
│   ├── restrictionService.ts
│   ├── wishlistService.ts
│   ├── drawService.ts
│   └── notificationService.ts
├── styles/                      # index.css, atelier.css, workshop.css, storybook.css
├── types/
│   └── index.ts                 # Domain & DTO TypeScript definitions
└── utils/
    └── format.ts                # Formatting helpers
```

### Routes (`src/app/router.tsx`)
| Route | Page Component | Auth Required | Purpose |
| --- | --- | --- | --- |
| `/` | `HomeRoute` (`LandingPage`) | No | Public 3-theme landing page when signed out; redirects to `/dashboard` when signed in |
| `/login` | `LoginPage` | No | Email/password login, forgot password, `?redirect=` preservation |
| `/signup` | `SignupPage` | No | Registration with password validation & redirect handling |
| `/dashboard` | `DashboardPage` | Yes | User's created/joined events, countdowns, notifications |
| `/create-event` | `CreateEventPage` | Yes | Create new Secret Santa event (Draft or Open Registration) |
| `/join` & `/join/:inviteCode` | `JoinEventPage` | No (prompts sign-in to join) | 6-character invite code entry, preview, join flow |
| `/events/:eventId` | `EventDashboardPage` | Yes | 6-tab workspace: Overview, Participants, Restrictions, Draw, Settings, Activity Log |
| `/events/:eventId/wishlist` | `WishlistPage` | Yes | Personal wishlist CRUD, priority, drag-and-drop reorder |
| `/events/:eventId/draw` | `DrawPage` | Yes | Pre-draw readiness/execution (organiser) & post-draw reveal animations |
| `/events/:eventId/my-assignment` | `MyAssignmentPage` | Yes | Private view of assigned recipient & their permitted wishlist |

### Existing Data Models (`src/types/index.ts`)
- **`User`**: `id`, `name`, `email`, `city?`, `avatarUrl?`
- **`Event`**: `id`, `name`, `description?`, `organiserId`, `organiserName?`, `organiserAvatarUrl?`, `budget`, `budgetMin?`, `currency`, `location?`, `exchangeDate`, `registrationDeadline`, `registrationClosed?`, `status` (`DRAFT | REGISTRATION_OPEN | DRAW_COMPLETED | EXCHANGE_COMPLETED`), `participantCount`, `inviteCode?`, `drawVersion?`, `createdAt`
- **`Participant`**: `id`, `userId`, `name`, `city?`, `avatarUrl?`, `role` (`ORGANISER | PARTICIPANT`), `status` (`ACTIVE | WITHDRAWN`), `joinedAt`
- **`Restriction`**: `id`, `eventId`, `blockerUserId`, `blockedUserId`, `blockedUserName?`, `createdAt`
- **`Wishlist` & `WishlistItem`**: `id`, `eventId`, `ownerId`, `items[]` (`id`, `name`, `description?`, `productUrl?`, `imageUrl?`, `estimatedPrice?`, `priority: LOW | MEDIUM | HIGH`, `order?`), `updatedAt`
- **`MyAssignment`**: `eventId`, `eventName`, `drawVersion`, `assignmentUpdated?`, `budget`, `budgetMin?`, `currency`, `exchangeDate`, `registrationDeadline`, `recipient` (`id`, `name`, `city?`, `email?`, `avatarUrl?`)
- **`DrawStatus` & `DrawReadiness`**: `canStartDraw`, `participantCount`, `minimumParticipants`, `registrationClosed`, `hasAlreadyDrawn`, `issues[]`
- **`DrawResult`**: `success`, `eventId`, `drawVersion`, `message`, `errorCode?` (`INSUFFICIENT_PARTICIPANTS | REGISTRATION_OPEN | IMPOSSIBLE_MATCHING | UNAUTHORIZED | ALREADY_DRAWN`)
- **`WithdrawalResult`**: `success`, `repairedAssignments`, `message`
- **`ActivityItem`** & **`Notification`**: Non-sensitive event milestones and user-scoped alerts (`read` flag).

### Existing Mock Services (`src/services/contracts.ts`)
All UI components communicate exclusively through 7 service interfaces backed today by `src/mocks/mockServerDb.ts`:
- `AuthService` (`login`, `signup`, `logout`, `getCurrentUser`, `requestPasswordReset`, plus demo-only `switchDemoUser`, `listDemoUsers`)
- `EventService` (`getEvents`, `getEvent`, `createEvent`, `updateEvent`, `previewInvite`, `joinEvent`, `getActivityLog`)
- `ParticipantService` (`getParticipants`, `withdrawFromEvent`, plus organiser/demo helpers `inviteDemoParticipant`, `removeParticipant`)
- `RestrictionService` (`getMyRestrictions`, `addRestriction`, `removeRestriction`)
- `WishlistService` (`getMyWishlist`, `addItem`, `updateItem`, `deleteItem`, `reorderItems`, `getAssignedRecipientWishlist`)
- `DrawService` (`getDrawStatus`, `startDraw`, `getMyAssignment`)
- `NotificationService` (`getNotifications`, `markAsRead`, `markAllAsRead`)

---

## C. Frontend-Backend Relationship

| Layer | Responsibilities |
| --- | --- |
| **Frontend (React + Vite)** | UI rendering across 3 themes, client-side form validation (Zod), loading/error/empty states, optimistic/smooth UX (reveal animations, drag-and-drop), calling typed service contracts, routing based on auth & event state. |
| **Backend (AWS)** | Authoritative authentication (JWT verification), role & membership authorisation, persistent storage, server-side invite validation, constraint-aware draw execution, post-draw assignment repair, strict privacy enforcement, notification generation, and audit logging. |

**Migration Principle**: The UI components and `src/services/contracts.ts` remain unchanged; only the concrete implementations inside `src/services/*.ts` swap from `mockDb` to AWS Amplify / API Gateway + Cognito calls.

---

## D. Backend Responsibilities

1. **Identity & Session**: User registration, login, logout, password reset, and deriving `userId` strictly from verified JWT claims.
2. **Event Lifecycle**: Create/update events, generate unique invite codes, enforce valid status transitions (`DRAFT` -> `REGISTRATION_OPEN` -> `DRAW_COMPLETED` -> `EXCHANGE_COMPLETED`), and enforce organiser-only mutations.
3. **Membership & Invitations**: Preview invites safely, validate registration windows, prevent duplicate joins, and manage participant withdrawals/removals.
4. **Private Restrictions**: Validate both users are active event members, store directed blocks (`blockerUserId -> blockedUserId`), and return only the caller's own restrictions.
5. **Wishlists**: CRUD + item reordering for the authenticated owner; server-side resolution of `getAssignedRecipientWishlist(eventId)` only after `DRAW_COMPLETED`.
6. **Draw Engine**: Verify organiser role, closed registration, and `>= 3` active participants; compute a valid derangement with restrictions; store assignments atomically; increment `drawVersion`.
7. **Withdrawal & Repair**: Remove pre-draw participants cleanly; post-draw, repair affected assignments atomically without exposing mappings, and notify only affected users.
8. **Notifications & Activity**: Emit non-sensitive activity entries and per-user notifications; support marking read.

---

## E. AWS Architecture Proposal

- **AWS Amplify (Gen 2)**: Infrastructure-as-code orchestration, environment management, and frontend hosting/CI.
- **Amazon Cognito (User Pools)**: User signup, sign-in, password recovery, JWT issuance (`sub`, `email`, `name`), and API authorisation.
- **Amazon API Gateway (HTTP/REST API) or AWS AppSync**: Exposes typed endpoints matching `contracts.ts` with a Cognito Authorizer.
- **AWS Lambda (Node.js / TypeScript)**: Stateless business logic handlers for events, invites, wishlists, restrictions, draw solver, withdrawal repair, and notifications.
- **Amazon DynamoDB**: Low-latency NoSQL persistence using conditional writes and `TransactWriteItems` for atomic draw/repair state transitions.
- **Amazon S3 (Optional, Future)**: Presigned URLs for user avatars and wishlist product image uploads (currently external URLs).
- **Amazon CloudWatch**: Structured Lambda logs, metrics, and alarms—explicitly scrubbing giver-recipient pairs and sensitive payloads.

---

## F. Database Design Proposal (DynamoDB Single-Table Design)

A single-table DynamoDB design (`SecretSantaTable`) with `PK` (Partition Key), `SK` (Sort Key), and targeted GSIs supports all access patterns with minimal round-trips and atomic transactions.

### Key Schema & Entities
| Entity | `PK` | `SK` | Key Attributes |
| --- | --- | --- | --- |
| **User Profile** | `USER#<userId>` | `PROFILE` | `name`, `email`, `city`, `avatarUrl` |
| **Event** | `EVENT#<eventId>` | `METADATA` | `name`, `organiserId`, `budget`, `budgetMin`, `currency`, `status`, `registrationClosed`, `inviteCode`, `drawVersion`, `participantCount` |
| **Invite Lookup** | `INVITE#<inviteCode>` | `METADATA` | `eventId`, `expiresAt` |
| **Participant** | `EVENT#<eventId>` | `PARTICIPANT#<userId>` | `role`, `status` (`ACTIVE`/`WITHDRAWN`), `joinedAt` |
| **User-Event Index** | `USER#<userId>` | `EVENT#<eventId>` | Denormalised summary for fast `/dashboard` queries |
| **Restriction** | `EVENT#<eventId>` | `RESTRICTION#<blockerId>#<blockedId>` | `restrictionId`, `blockerUserId`, `blockedUserId` |
| **Wishlist** | `EVENT#<eventId>` | `WISHLIST#<userId>` | `items[]` (ordered array or sub-items), `updatedAt` |
| **Assignment** | `EVENT#<eventId>` | `ASSIGNMENT#<giverUserId>` | `recipientUserId`, `drawVersion`, `assignmentUpdated` (never exposed in bulk) |
| **Activity Log** | `EVENT#<eventId>` | `ACTIVITY#<timestamp>#<id>` | `type`, `title`, `detail` (no assignment data) |
| **Notification** | `USER#<userId>` | `NOTIF#<timestamp>#<id>` | `eventId`, `type`, `title`, `message`, `read` |

### Concurrency & Privacy Controls
- **Conditional Writes & Optimistic Locking**: `drawVersion` and `status` conditions prevent concurrent double-draws or joining after registration closes.
- **Atomic Transactions (`TransactWriteItems`)**: Draw completion writes all `ASSIGNMENT#<giverUserId>` items, updates `EVENT#<eventId>` (`status = DRAW_COMPLETED`, `drawVersion += 1`), and writes `ACTIVITY#...` atomically.
- **Strict Read Isolation**: `GET /events/{eventId}/assignment/me` queries only `PK = EVENT#<eventId>, SK = ASSIGNMENT#<callerSub>`.

---

## G. API Contract Proposal

All endpoints (except `previewInvite` and auth) require a valid Cognito JWT. The backend always derives `callerUserId` from the verified token.

| Operation | Method & Path | AuthZ | Notes / Error Codes |
| --- | --- | --- | --- |
| List my events | `GET /events` | Authenticated | Returns only events where caller is a participant |
| Create event | `POST /events` | Authenticated | Validates `registrationDeadline <= exchangeDate`, `budget >= budgetMin` |
| Get event | `GET /events/{eventId}` | Event Member | `403` if not a member |
| Update event | `PATCH /events/{eventId}` | Organiser | Enforces valid status transitions & organiser role |
| Preview invite | `GET /invites/{inviteCode}` | Public / Optional Auth | Returns `EventInvitePreview` (`alreadyJoined`, `isExpired`, `drawCompleted`) |
| Join event | `POST /events/join` | Authenticated | Validates code, open registration, non-duplicate |
| List participants | `GET /events/{eventId}/participants` | Event Member | Never includes assignment data |
| Remove participant | `DELETE /events/{eventId}/participants/{id}` | Organiser | Pre-draw only |
| Withdraw | `POST /events/{eventId}/withdraw` | Event Member | Pre-draw removal or post-draw repair |
| My restrictions | `GET /events/{eventId}/restrictions/me` | Event Member | Returns only `blockerUserId === callerUserId` |
| Add/Remove restriction | `POST /events/{eventId}/restrictions`, `DELETE .../restrictions/{id}` | Event Member | Validates target is in event; blocks self/duplicates |
| My wishlist | `GET /events/{eventId}/wishlist/me` | Event Member | Owner CRUD via `POST/PATCH/DELETE/PUT .../wishlist/items` |
| Recipient wishlist | `GET /events/{eventId}/wishlist/recipient` | Event Member | Post-draw only; resolves `recipientUserId` server-side |
| Draw status | `GET /events/{eventId}/draw/status` | Event Member | Returns `DrawReadiness` & `hasAssignmentForCurrentUser` |
| Start draw | `POST /events/{eventId}/draw` | Organiser | `INSUFFICIENT_PARTICIPANTS`, `REGISTRATION_OPEN`, `IMPOSSIBLE_MATCHING`, `ALREADY_DRAWN` |
| My assignment | `GET /events/{eventId}/assignment/me` | Event Member | Returns `MyAssignment` for caller only |
| Activity log | `GET /events/{eventId}/activity` | Event Member | Non-sensitive milestones only |
| Notifications | `GET /notifications`, `PATCH /notifications/{id}/read`, `POST /notifications/read-all` | Authenticated | Scoped to `callerUserId` |

---

## H. Draw Algorithm Design

The existing `src/mocks/mockDrawSolver.ts` (`solveSecretSantaMatching`) provides the exact reference algorithm to run inside the Draw Lambda:
1. **Validation**: Require `>= 3` active participants and closed registration.
2. **Constraint Graph**: Build `blockedBy` map where every participant blocks themselves (`uid -> uid`) plus all directed `Restriction` edges (`blockerUserId -> blockedUserId`).
3. **Feasibility Pre-Checks**:
   - Every giver must have `>= 1` eligible recipient.
   - Every participant must be receivable by `>= 1` giver.
4. **Randomised MRV Backtracking**:
   - Shuffle each giver's valid recipient list for uniform randomness.
   - Order givers by **Minimum Remaining Values (MRV)** (fewest valid candidates first) to prune dead ends early.
   - Search with a bounded step limit (`maxSteps`) for a complete bijection (each participant gives to 1 and receives from 1).
5. **Failure & Atomicity**: If no valid matching exists, return `IMPOSSIBLE_MATCHING` without writing any partial assignments. On success, commit all assignments and `DRAW_COMPLETED` status in one DynamoDB transaction.

---

## I. Withdrawal and Assignment Repair

### Before the Draw
- Mark participant `WITHDRAWN` (or remove), decrement `participantCount`, ignore their restrictions in future draws, append `PARTICIPANT_WITHDREW` to activity log, and notify the organiser.

### After the Draw
1. Identify the withdrawing user `W`, their previous giver `G` (who gave to `W`), and their previous recipient `R` (who received from `W`).
2. Run `solveSecretSantaMatching` over the remaining active participants with `preferPreserveExisting = true`, which prioritises each giver's existing recipient at the front of their candidate list.
   - Simple case: if `G` does not block `R`, `G -> R` closes the cycle with **zero disruption** to all other participants.
   - Constrained case: if `G` blocks `R`, backtracking minimally reassigns nearby edges while keeping as many existing pairs intact as possible.
3. If no valid repair exists (e.g., `< 3` remaining participants or impossible constraints), abort without overwriting committed state and return a clear failure.
4. On success, atomically update only changed assignments (`assignmentUpdated = true`), increment `drawVersion`, log `ASSIGNMENT_UPDATED`, and notify **only** the participants whose recipient changed.

---

## J. Security Model

- **Zero Client Trust**: Never trust client-supplied `userId`, `role`, or `organiserId`; derive identity from Cognito JWT `sub`.
- **Role & Membership Checks**: Every `/events/{eventId}/*` handler verifies active membership; settings, participant removal, and draw execution require `role === 'ORGANISER'`.
- **Assignment Privacy**: No endpoint ever returns the full assignment map—not even to the organiser.
- **Wishlist Isolation**: `getAssignedRecipientWishlist` resolves the recipient from the server-side assignment record, never from a query parameter.
- **Safe Logging**: CloudWatch logs record event IDs, `drawVersion`, and error codes, never giver-recipient pairs or PII beyond what is operationally required.

---

## K. Notifications and Activity

- **Activity Log (`ActivityItem`)**: Event-wide, non-sensitive milestones (`EVENT_CREATED`, `PARTICIPANT_JOINED`, `WISHLIST_UPDATED`, `REGISTRATION_CLOSED`, `DRAW_COMPLETED`, `ASSIGNMENT_UPDATED`, `PARTICIPANT_WITHDREW`, `EVENT_UPDATED`). Never names who drew whom.
- **Notifications (`Notification`)**: User-scoped alerts (`INVITE`, `DRAW`, `ASSIGNMENT_UPDATE`, `REMINDER`, `WITHDRAWAL`) with `read` state. Assignment update notifications tell a user *their* assignment was updated without revealing anyone else's pairing.

---

## L. Frontend Integration Plan

1. **Auth (`src/services/authService.ts` + `AuthProvider`)**: Connect to Cognito via `aws-amplify/auth`; remove or gate `switchDemoUser`/`listDemoUsers` behind a dev flag.
2. **API Client**: Add a lightweight authenticated fetch/GraphQL wrapper attaching the Cognito JWT `Authorization` header and mapping backend error codes to user-friendly messages.
3. **Service Adapters**: Replace `mockDb.*` calls in `eventService.ts`, `participantService.ts`, `restrictionService.ts`, `wishlistService.ts`, `drawService.ts`, and `notificationService.ts` one by one while keeping `src/services/contracts.ts` intact.
4. **Demo Controls**: Gate `resetDemoEnvironment()` and demo quick-fill buttons on `LoginPage` / `JoinEventPage` behind `import.meta.env.DEV`.

---

## M. Risks and Unanswered Questions

### Technical & Concurrency Risks
- **Concurrent Draw / Withdrawal**: Two simultaneous `startDraw` calls or a `withdraw` racing with `startDraw` could corrupt state without DynamoDB conditional checks on `status` and `drawVersion`.
- **Invite Code Collisions / Brute Force**: Short 6-character codes need rate limiting and uniqueness checks on creation.
- **Post-Draw Withdrawal Below 3 Participants**: If a 3-person event loses a participant after the draw, no valid Secret Santa cycle exists for 2 people (requires clear organiser resolution UX).

### Product Decisions Requiring Confirmation
1. **Can an organiser participate in the draw or also be a non-participating host?** (Currently `EventDashboardPage` / `mockSeed` treats the organiser as a `Participant` with `role: 'ORGANISER'`.)
2. **Should wishlist edits after `DRAW_COMPLETED` notify the assigned Secret Santa?**
3. **Should `EXCHANGE_COMPLETED` transition automatically after `exchangeDate` or manually by the organiser?**
4. **Are S3 image uploads required for MVP, or are external `imageUrl` links sufficient initially?**

---

## N. Recommended Development Sequence

1. **Infrastructure & Auth**: Set up Amplify Gen 2, Cognito User Pool, and `SecretSantaTable` in DynamoDB.
2. **Core Event & Membership APIs**: Implement user profiles, event CRUD, invite preview/join, and participant listing.
3. **Restrictions & Wishlists**: Implement private restriction management and owner-scoped wishlist CRUD/reordering.
4. **Draw Engine & Private Reveal**: Port `solveSecretSantaMatching` to Lambda with atomic DynamoDB transactions, `getMyAssignment`, and `getAssignedRecipientWishlist`.
5. **Withdrawal & Repair**: Implement pre-draw removal and post-draw minimal-change repair.
6. **Notifications, Activity & Hardening**: Add notification triggers, CloudWatch alarms, rate limiting, and end-to-end integration testing against the existing frontend.
