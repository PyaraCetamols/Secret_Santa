<div align="center">

<h1>Secret Santa, Sorted</h1>

<p><strong>Privacy-first, constraint-aware Secret Santa exchanges for friends across cities — powered by AWS serverless infrastructure.</strong></p>

<p>
  <img src="public/assets/avatars/santa.svg" width="44" height="44" alt="Santa avatar" />
  <img src="public/assets/avatars/reindeer.svg" width="44" height="44" alt="Reindeer avatar" />
  <img src="public/assets/avatars/snowman.svg" width="44" height="44" alt="Snowman avatar" />
  <img src="public/assets/avatars/penguin.svg" width="44" height="44" alt="Penguin avatar" />
  <img src="public/assets/avatars/pine-tree.svg" width="44" height="44" alt="Christmas tree avatar" />
  <img src="public/assets/avatars/hot-cocoa.svg" width="44" height="44" alt="Hot cocoa avatar" />
</p>

<p>
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=111" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.8" />
  <img src="https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 6" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
  <img src="https://img.shields.io/badge/AWS_Amplify-Gen_2-FF9900?style=flat-square&logo=awsamplify&logoColor=white" alt="AWS Amplify Gen 2" />
  <img src="https://img.shields.io/badge/Amazon_Cognito-Auth-DD344C?style=flat-square&logo=amazonaws&logoColor=white" alt="Amazon Cognito" />
  <img src="https://img.shields.io/badge/AWS_Lambda-Node.js_20-FF9900?style=flat-square&logo=awslambda&logoColor=white" alt="AWS Lambda" />
  <img src="https://img.shields.io/badge/Amazon_DynamoDB-Single--Table-4053D6?style=flat-square&logo=amazondynamodb&logoColor=white" alt="Amazon DynamoDB" />
  <img src="https://img.shields.io/badge/Vitest-12%20tests-6E9F18?style=flat-square&logo=vitest&logoColor=white" alt="Vitest" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="MIT License" />
  <a href="https://secret-santa-70t3jd.amplify.app/">
  <img src="https://img.shields.io/badge/Live_Demo-Visit_App-17402C?style=flat-square" alt="Live Demo" />
</a>
</p>

<p>
  <a href="https://secret-santa-70t3jd.amplify.app/"><strong> Live Demo →</strong></a>
</p>

</div>

---

**Secret Santa, Sorted** is a full-stack web application built for **WinterHacks** to organize multi-city Christmas gift exchanges without spreadsheets, spoiler-prone organiser chats, or broken pairings. Participants sign up, join events via 6-character invitation codes, curate private wishlists, declare one-way exclusion rules, and privately reveal their assigned recipient — backed by an authoritative AWS serverless API that enforces privacy at the data layer and safely repairs assignments when someone drops out after the draw.

It also ships with **zero-config dual-mode execution**: connect it to a real AWS Amplify Gen 2 backend (Cognito, API Gateway HTTP API, Lambda, DynamoDB) or run it immediately against an encapsulated in-memory mock backend for quick local evaluation.

## Table of Contents

- [The Problem](#the-problem)
- [Features](#features)
- [Three Visual Directions](#three-visual-directions)
- [Screenshots](#screenshots)
- [How It Works](#how-it-works)
- [The Matching Algorithm](#the-matching-algorithm)
- [AWS Architecture](#aws-architecture)
- [AWS Services and Responsibilities](#aws-services-and-responsibilities)
- [API Overview](#api-overview)
- [Privacy and Security](#privacy-and-security)
- [Technology Stack](#technology-stack)
- [Running Locally](#running-locally)
- [Project Structure](#project-structure)
- [Testing](#testing)
- [Limitations & Future Improvements](#limitations--future-improvements)
- [Acknowledgements](#acknowledgements)
- [License](#license)

---

## The Problem

Coordinating Secret Santa for friends scattered across different cities quickly breaks down in group chats and ad-hoc randomizers:

- **Cross-city coordination:** Tracking registration deadlines, exchange dates, budgets, and participants across multiple concurrent groups is error-prone.
- **Budget alignment:** Without a shared min/max budget and currency per event, gift expectations drift.
- **Private wishlists:** Sharing gift ideas publicly spoils the surprise, while DMing the organiser exposes everyone's list to a single person.
- **Forbidden pairings:** Partners, roommates, siblings, or last year's match often shouldn't be paired — and users should be able to declare those blocks privately.
- **Exact one-to-one matching:** Naive random shuffling creates self-draws, duplicate recipients, or constraint violations.
- **Late dropouts without spoilers:** When someone withdraws *after* the draw has already run, re-running a fresh draw reshuffles everyone else and spoils gifts already bought.

**Secret Santa, Sorted** treats assignment privacy and constraint satisfaction as backend invariants — not UI conventions. Even the event organiser cannot view the full giver-to-recipient mapping.

---

## Features

All features below are verified in the current repository across both the React frontend and the AWS backend (plus the parity mock backend).

### Event Creation, Onboarding & Management
- **Multi-event workspace:** Create and participate in multiple Secret Santa events simultaneously with event switching (`Prev / Dropdown / Next`) directly inside `/events/:eventId`, grouped into **Upcoming Events** and **Past Events**.
- **6-character invite codes & public preview:** Every event receives an alphanumeric invite code. Unauthenticated visitors can preview event details via `GET /public/invites/{inviteCode}` before signing up or logging in to join.
- **Registration lifecycle locking:** New sign-ups are blocked automatically once an event's registration is closed, its draw has completed, or its exchange date has passed.
- **Role-aware 6-tab event workspace (`/events/:eventId`):**
  - **Overview:** Event details, budget, dates, independent event-specific countdown timer, invite sharing (hidden when closed), and withdrawal dialog for non-organisers.
  - **Participants:** Active guest list with deterministic Christmas avatars and pre-draw organiser removal (never displays assignments).
  - **Restrictions:** Searchable, private, directed block list (`A` will not draw `B`), locked once the draw completes.
  - **Draw:** Organiser readiness checklist (minimum 3 participants, registration closed), confirmation dialog, and constraint-aware draw execution.
  - **Settings:** Organiser-only editor for name, description, budget range, currency (`INR`, `USD`, `GBP`, `EUR`), dates, location, and status transitions.
  - **Activity Log:** Non-sensitive milestone feed (never records pairings or restriction details).
- **Dashboard event classification & Past Events separation:** A shared classifier (`src/utils/format.ts`) partitions events into three mutually exclusive categories — **Running** (not drawn, exchange date in the future), **Draw Completed** (draw completed, exchange date still in the future), and **Closed** (exchange date has passed, regardless of draw status) — and moves past events into a separate **Past Events** section while keeping them accessible.

### Authentication & Profiles
- **Email/password sign-up & login:** Powered by Amazon Cognito (`aws-amplify/auth`) with Zod client validation and a password policy matching the backend (`minLength: 8`, lowercase + number required).
- **Frictionless onboarding:** A Cognito `preSignUp` Lambda trigger auto-confirms users and auto-verifies emails so participants can sign in immediately after registering.
- **Forgot-password OTP flow:** Multi-step reset flow (`email → OTP → new password`) using Cognito `resetPassword` and `confirmResetPassword`, preserving the email entered on the sign-in screen.
- **Deterministic Christmas avatars:** 12 local, gender- and age-neutral SVG illustrations (`public/assets/avatars/*.svg`) assigned via a stable FNV-1a hash of the user ID whenever a profile picture is missing, fails to load, or uses the legacy grey placeholder (`/assets/default-avatar.jpg`). Valid external profile photos continue to render normally.

### Budget & Wishlist Management
- **Per-event budget & currency:** Supports optional minimum budget (`budgetMin`), maximum budget (`budget`), and `INR`, `USD`, `GBP`, or `EUR` formatting.
- **Private wishlists (`/events/:eventId/wishlist`):** Add, edit, delete (with **Undo** toast), assign priorities (`LOW` / `MEDIUM` / `HIGH`), include product URLs and estimated prices, and drag-and-drop reorder items (`@dnd-kit`).
- **Date-gated read-only lock:** Both the frontend and backend lock wishlist mutations for an event once its `exchangeDate` has passed while preserving read access and keeping future events editable.
- **Server-resolved recipient wishlist:** Participants fetch their assigned recipient's wishlist via `GET /events/{eventId}/wishlist/recipient` — the client never supplies a recipient ID.

### Independent Event Countdowns
- **Smart formatting (`src/hooks/useCountdown.ts`):** Displays `HH : MM : SS` when under 24 hours remaining, and switches to `XX days : XX hrs : XX mins : XX secs` (hours bounded `00–23`) at 24 hours or more. Handles zero, expired, and invalid dates without negative values and cleans up intervals properly.
- **Dashboard countdown carousel:** Selects the closest upcoming event needing a countdown by default, excludes events whose exchange date has passed, supports prev/next/dot/keyboard navigation, and shows `"Draw Completed!"` for completed draws, `"No upcoming events"` when all joined events are past, or `"No events joined yet!"` for new accounts.
- **Isolated event-page timers:** Pages under `/events/:eventId` derive their countdown strictly from the route's `eventId` — completely independent of the Dashboard carousel selection.

### Draw, Reveal & Notifications
- **Animated parcel/envelope reveal (`/events/:eventId/draw`):** Theme-matched reveal experience (wax-sealed envelope, ribboned parcel with confetti, or starlight letter) plus a full assignment & wishlist view (`/events/:eventId/my-assignment`).
- **In-app notifications popover:** Tracks invites, draw completions, assignment updates after withdrawals, and reminders with unread indicator, mark-as-read, and mark-all-read actions.

---

## Three Visual Directions

The UI ships with three complete, switchable visual directions accessible anytime from the floating **A / B / C / Theme** control (`src/components/common/DirectionSwitcher.tsx`):

| Code | Direction | Aesthetic | Typography |
| :--- | :--- | :--- | :--- |
| **A** | **The Gift Atelier** (`atelier`) | Warm ivory paper, evergreen, antique gold, wax seals, ledger rules | Playfair Display, Work Sans, Caveat |
| **B** | **North Pole Workshop** (`workshop`) | Deep pine green, warm cream cards, cranberry & gold accents, 3D parcel shelf, drag-and-drop corkboard | Fredoka, Nunito Sans, Caveat |
| **C** | **A Christmas Storybook** (`storybook`) | Midnight winter sky, champagne gold, parchment sheets, arched village window, starlight reveal | Fraunces, Karla, Caveat |

---

## Screenshots

### Landing Page
![Public Landing Page — The Gift Atelier](docs/screenshots/landing-atelier.png)

### Dashboards Across All Three Themes
| Direction A — The Gift Atelier (Live Multi-Day Countdown) | Direction B — North Pole Workshop (Parcel Shelf & Draw Completed) |
| :---: | :---: |
| ![Atelier Dashboard with live countdown](docs/screenshots/dashboard-atelier.png) | ![Workshop Dashboard with parcel shelf](docs/screenshots/dashboard-workshop.png) |

![Storybook Dashboard with midnight village window](docs/screenshots/dashboard-storybook.png)

### Event Workspace, Wishlist & Private Reveal
| 6-Tab Event Workspace & Switcher | Corkboard Wishlist (Read-Only Post-Exchange) |
| :---: | :---: |
| ![Event Workspace with switcher and tabs](docs/screenshots/event-workspace.png) | ![Workshop Corkboard Wishlist](docs/screenshots/wishlist-workshop.png) |

![Private Reveal Letter — A Christmas Storybook](docs/screenshots/reveal-storybook.png)

---

## How It Works

```mermaid
flowchart TD
    A["Organiser creates event<br/>(budget, currency, deadline, exchange date)"] --> B["Shares 6-char invite code / link"]
    B --> C["Friends preview event<br/>(GET /public/invites/:code)"]
    C --> D["Sign up / Sign in via Cognito<br/>(preSignUp auto-confirms email)"]
    D --> E["Join event<br/>(POST /events/join)"]
    E --> F["Participants manage privately:<br/>• Wishlist items & priorities<br/>• One-way block list (A -> B)"]
    F --> G{"Organiser closes registration<br/>(& >= 3 active participants)"}
    G -- "No" --> F
    G -- "Yes" --> H["Organiser starts draw<br/>(POST /events/:eventId/draw)"]
    H --> I["Lambda runs MRV backtracking solver<br/>over all active participants & restrictions"]
    I -- "No valid matching" --> J["Returns error to organiser only;<br/>no assignments saved"]
    I -- "Valid bijection found" --> K["Atomic DynamoDB TransactWrite<br/>(status = DRAW_COMPLETED, drawVersion = 1)"]
    K --> L["Each participant receives notification &<br/>privately reveals only their own recipient"]
    L --> M{"Late dropout before<br/>exchange completes?"}
    M -- "Yes" --> N["Lambda runs minimal-change repair<br/>preserving unaffected pairs & bumps drawVersion"]
    N --> O["Atomic DynamoDB commit;<br/>only affected givers notified"]
    O --> L
    M -- "No" --> P["Exchange date passes →<br/>Event moves to Closed / Past Events"]
```

---

## The Matching Algorithm

Both the authoritative backend ([`amplify/functions/api/lib/solver.ts`](amplify/functions/api/lib/solver.ts)) and the local mock fallback ([`src/mocks/mockDrawSolver.ts`](src/mocks/mockDrawSolver.ts)) implement `solveSecretSantaMatching` as a **constraint-satisfaction solver** over directed edges.

### Formal Constraints

Given a set of active participant IDs $V$ and a set of directed restrictions $R \subseteq V \times V$, the solver seeks a bijection $f: V \to V$ such that:

- **Minimum group size:** $|V| \ge 3$ and all IDs in $V$ are unique.
- **No self-assignment:** $\forall u \in V,\; f(u) \ne u$.
- **Directed restrictions honoured:** $\forall (a, b) \in R,\; f(a) \ne b$. (If `A` blocks `B`, `B` may still draw `A` unless `(B, A) ∈ R` as well.)
- **Complete matching:** Every active participant gives to exactly one person and receives from exactly one person.

### How `solveSecretSantaMatching` Works

1. **Blocked-set construction:** Initializes each participant's blocked set with themselves (`{u}`), then adds every directed restriction `blockerUserId -> blockedUserId` where both users are in the active pool.
2. **Upfront feasibility checks:**
   - Rejects immediately if any giver has zero eligible recipients (`"Restrictions leave at least one participant with no eligible recipient."`).
   - Rejects immediately if any participant cannot receive a gift from any other giver (`"Restrictions prevent one or more participants from receiving a gift."`).
3. **Candidate shuffling (randomness):** Uses Fisher–Yates shuffling on each giver's eligible recipient list so repeated draws are randomized.
4. **MRV backtracking:** Orders givers by **Minimum Remaining Values** (fewest valid candidate recipients first) and runs depth-first backtracking with a `usedRecipients` set and a safety cap of **`50,000` steps**.
5. **Post-solve verification (backend):** In `amplify/functions/api/lib/solver.ts`, `verifyCompleteMatching` independently asserts size, membership, no self-assignments, no violated blocks, and unique recipients before returning `{ ok: true, assignments }`.

```text
function solveSecretSantaMatching(participantIds, restrictions, existingAssignments?, preferPreserveExisting = false):
    verify uniqueIds.length >= 3 and no duplicates
    for each u in uniqueIds:
        blockedBy[u] = { u }
    for each (blocker, blocked) in restrictions:
        if both in uniqueIds: blockedBy[blocker].add(blocked)

    for each giver in uniqueIds:
        valid = shuffle([r in uniqueIds | r not in blockedBy[giver]])
        if valid is empty: return { ok: false, reason: "no eligible recipient" }
        if preferPreserveExisting and existingAssignments.has(giver):
            move existingAssignments[giver] to index 0 of valid (if present)
        candidates[giver] = valid

    verify every recipient has at least one giver who has not blocked them

    orderedGivers = sort uniqueIds by candidates[giver].length ASC
                    (tie-break by preservability when repairing)

    backtrack(idx):
        if idx == orderedGivers.length: return true
        if ++steps > 50_000: return false
        for rec in candidates[orderedGivers[idx]]:
            if rec not in usedRecipients:
                mark rec used; result[giver] = rec
                if backtrack(idx + 1): return true
                unmark rec; delete result[giver]
        return false

    verifyCompleteMatching(uniqueIds, blockedBy, result)
    return { ok: true, assignments: result }
```

### Handling Impossible Constraints

Adding a restriction does **not** run a pre-flight check against the group; instead, impossible states are caught cleanly when the organiser attempts the draw:

- `startDraw` returns `{ success: false, errorCode: 'IMPOSSIBLE_MATCHING', message: <reason> }`.
- No assignments are saved and the event status remains unchanged (`DRAFT` or `REGISTRATION_OPEN`).
- Only the organiser who triggered the draw sees the error message; no restriction owner is identified and other participants are not notified.

> **Note on completeness:** Because the solver uses depth-first backtracking with a `50,000`-step limit (rather than polynomial-time maximum bipartite matching), extremely large and densely constrained graphs could theoretically hit the step cap and report no valid matching even if one exists.

### Late Dropout Handling & Assignment Repair

When a non-organiser participant calls `POST /events/{eventId}/withdraw`:

- **Pre-draw (`status !== 'DRAW_COMPLETED'`):** Marks the participant withdrawn, decrements `participantCount`, removes their `USER_EVENT` link, and logs a non-sensitive activity entry.
- **Post-draw (`status === 'DRAW_COMPLETED'`):**
  1. Verifies at least **3** active participants will remain (otherwise aborts with `409 INSUFFICIENT_PARTICIPANTS`).
  2. Reads existing assignments **strictly inside Lambda memory** (`getAllAssignmentsInternal` — never exposed on any API route).
  3. Removes restrictions involving the withdrawn user and calls `solveSecretSantaMatching(remainingIds, activeRestrictions, prevMap, true)` with `preferPreserveExisting = true`.
  4. **Minimal-change repair:** Moving each giver's previous recipient to index `0` of their candidate list (and breaking MRV ties in favor of preservable edges) locks in unaffected pairings wherever constraints permit, rather than reshuffling the entire group. *(This is a heuristic, not a guaranteed global minimum-edit optimum.)*
  5. Compares `prevMap` against the repaired matching, sets `assignmentUpdated = true` **only** on givers whose recipient changed, and increments `drawVersion`.
  6. Commits the updated event metadata, withdrawn participant status, `USER_EVENT` status update, deletion of the withdrawn user's assignment, new assignment records, and activity items **atomically** via DynamoDB `TransactWriteCommand` guarded by optimistic concurrency (`#st = :drawCompleted AND drawVersion = :expectedVersion`).
  7. Sends in-app notifications only to givers whose assignment changed (plus a summary notification to the organiser stating the guest withdrew and assignments were updated — without disclosing any pairings).

---

## AWS Architecture

All backend infrastructure is defined as code using **AWS Amplify Gen 2** (`amplify/backend.ts`) and **AWS CDK**.

```mermaid
flowchart LR
    subgraph Client["Frontend (Browser)"]
        UI["React 19 + Vite SPA<br/>(src/services/*)"]
        Fallback["Mock Fallback<br/>(src/mocks/mockServerDb.ts)<br/>when unconfigured or<br/>VITE_USE_MOCKS=true"]
    end

    subgraph AWS["AWS Cloud (Amplify Gen 2 / CDK)"]
        Cognito["Amazon Cognito<br/>User Pool & Client<br/>(email login, JWT tokens)"]
        PreSignUp["AWS Lambda<br/>preSignUp Trigger<br/>(autoConfirm & autoVerify)"]
        APIGW["Amazon API Gateway<br/>HTTP API v2<br/>(Cognito JWT Authorizer)"]
        ApiLambda["AWS Lambda<br/>secret-santa-api<br/>(Node.js 20 · 256 MB · 15s)"]
        DDB[("Amazon DynamoDB<br/>SecretSantaTable<br/>Single-Table · PK / SK<br/>Provisioned 5 RCU / 5 WCU")]
    end

    UI -- "Sign up / Sign in /<br/>Reset Password" --> Cognito
    Cognito -- "Trigger" --> PreSignUp
    UI -- "Public: GET /public/invites/:code" --> APIGW
    UI -- "HTTPS + Bearer ID Token<br/>(23 protected paths · 26 routes)" --> APIGW
    APIGW -- "Validate JWT" --> Cognito
    APIGW -- "Proxy Event" --> ApiLambda
    ApiLambda -- "AWS SDK v3<br/>(Get / Query / TransactWrite)" --> DDB
    UI -. "Local demo mode" .-> Fallback
```

### Request Flow (Authenticated)
1. The frontend calls `authService` (`aws-amplify/auth`) to obtain a Cognito session and ID token via `fetchAuthSession()` (`src/services/aws/apiClient.ts`).
2. `apiRequest` attaches `Authorization: Bearer <idToken>` and sends the request to the API Gateway HTTP API endpoint (`amplify_outputs.json` or `VITE_API_ENDPOINT`).
3. API Gateway's `HttpJwtAuthorizer` validates the token signature and audience against the Cognito User Pool before invoking the Lambda.
4. `secret-santa-api` (`amplify/functions/api/handler.ts`) extracts `sub`, `email`, `name`, and `custom:city` solely from verified JWT claims — never trusting client-supplied user IDs — delegates business logic to `SecretSantaBackendService`, and persists state to DynamoDB with `Cache-Control: no-store` JSON responses.

---

## AWS Services and Responsibilities

| AWS Service | Purpose in this project | How it is used | Relevant implementation |
| :--- | :--- | :--- | :--- |
| **AWS Amplify (Gen 2)** | Backend-as-code orchestration & local sandbox | Defines auth and Lambda resources via `defineBackend`, outputs `amplify_outputs.json` consumed by `aws-amplify` on the frontend. | `amplify/backend.ts`, `src/services/aws/amplifyConfig.ts` |
| **Amazon Cognito** | Identity, authentication & JWT issuance | Email-based User Pool with required `fullname` and optional `custom:city`, password policy (min 8 chars, lowercase + number), and forgot-password OTP flows. | `amplify/auth/resource.ts`, `amplify/backend.ts`, `src/services/authService.ts` |
| **AWS Lambda (`preSignUp`)** | Frictionless participant onboarding | Auto-confirms users and auto-verifies email addresses on sign-up (`autoConfirmUser = true`, `autoVerifyEmail = true`). | `amplify/auth/pre-sign-up/resource.ts`, `amplify/auth/pre-sign-up/handler.ts` |
| **Amazon API Gateway (HTTP API v2)** | REST API edge & JWT authorization | Exposes 1 public invite preview route and 23 protected paths (26 method routes) guarded by `HttpJwtAuthorizer`, plus CORS preflight headers. | `amplify/backend.ts` |
| **AWS Lambda (`secret-santa-api`)** | Core API, authorization, matching & repair | Node.js 20 function (256 MB, 15s timeout, JSON logging with 1-week retention) running route dispatch, membership/role checks, `solveSecretSantaMatching`, and withdrawal repair. | `amplify/functions/api/resource.ts`, `amplify/functions/api/handler.ts`, `amplify/functions/api/lib/service.ts` |
| **Amazon DynamoDB** | Single-table serverless database | Stores users, events, invites, participants, restrictions, wishlists, assignments, activity logs, and notifications under composite `PK`/`SK` keys; uses `TransactWriteCommand` with conditional expressions for atomic draws and repairs. Sized at 5 RCU / 5 WCU (inside Free Tier). | `amplify/backend.ts`, `amplify/functions/api/lib/db.ts` |

<details>
<summary><strong>DynamoDB Single-Table Key Design (<code>SecretSantaTable</code>)</strong></summary>

| Entity | Partition Key (`PK`) | Sort Key (`SK`) | Notes |
| :--- | :--- | :--- | :--- |
| User profile | `USER#<userId>` | `PROFILE` | Synced from Cognito claims on `/me` |
| User ↔ Event link | `USER#<userId>` | `EVENT#<eventId>` | Tracks `ACTIVE` / `WITHDRAWN` membership |
| Notification | `USER#<userId>` | `NOTIF#<createdAt>#<id>` | Scoped strictly to recipient user |
| Event metadata | `EVENT#<eventId>` | `METADATA` | Stores `status`, `drawVersion`, `registrationClosed` |
| Participant | `EVENT#<eventId>` | `PARTICIPANT#<userId>` | Active/withdrawn member record |
| Restriction | `EVENT#<eventId>` | `RESTRICTION#<blockerId>#<blockedId>` | Directed, queried by blocker prefix for user UI |
| Wishlist | `EVENT#<eventId>` | `WISHLIST#<ownerId>` | Private; recipient lookup resolved server-side |
| Assignment | `EVENT#<eventId>` | `ASSIGNMENT#<giverId>` | Single-item `Get` for caller; internal scan only on repair |
| Activity entry | `EVENT#<eventId>` | `ACTIVITY#<createdAt>#<id>` | Non-sensitive milestones only |
| Invite lookup | `INVITE#<CODE>` | `METADATA` | Maps 6-char uppercase code to `eventId` |

</details>

---

## API Overview

All routes except `GET /public/invites/{inviteCode}` require a valid Cognito JWT (`Authorization: Bearer <idToken>`).

| Area | Method & Path | Access |
| :--- | :--- | :--- |
| Profile | `GET /me` | Authenticated |
| Invites | `GET /public/invites/{inviteCode}` | Public |
| Invites | `GET /invites/{inviteCode}` | Authenticated |
| Events | `GET /events`, `POST /events`, `POST /events/join` | Authenticated |
| Event Details | `GET /events/{eventId}`, `PATCH /events/{eventId}` | Member (`PATCH`: Organiser only) |
| Participants | `GET /events/{eventId}/participants`, `DELETE /events/{eventId}/participants/{participantId}`, `POST /events/{eventId}/withdraw` | Member (`DELETE`: Organiser pre-draw) |
| Restrictions | `GET /events/{eventId}/restrictions/me`, `POST /events/{eventId}/restrictions`, `DELETE /events/{eventId}/restrictions/{restrictionId}` | Member (own records only, locked post-draw) |
| Wishlists | `GET /events/{eventId}/wishlist/me`, `POST /events/{eventId}/wishlist/items`, `PATCH /events/{eventId}/wishlist/items/{itemId}`, `DELETE /events/{eventId}/wishlist/items/{itemId}`, `PUT /events/{eventId}/wishlist/reorder` | Member (own wishlist; locked after `exchangeDate`) |
| Recipient Wishlist | `GET /events/{eventId}/wishlist/recipient` | Member (post-draw only, server-resolved) |
| Draw & Assignment | `GET /events/{eventId}/draw/status`, `POST /events/{eventId}/draw`, `GET /events/{eventId}/assignment/me` | Member (`POST /draw`: Organiser only) |
| Activity & Notifications | `GET /events/{eventId}/activity`, `GET /notifications`, `POST /notifications/read-all`, `PATCH /notifications/{notificationId}/read` | Member / Owner |

---

## Privacy and Security

### Implemented Mechanisms
- **JWT-verified identity:** Protected API Gateway routes validate Cognito ID tokens before invoking Lambda; handlers read caller identity strictly from `requestContext.authorizer.jwt.claims.sub`.
- **Single-assignment exposure:** No API route, service contract, React state, `localStorage`, or `sessionStorage` entry ever holds the full giver-to-recipient mapping. `GET /events/{eventId}/assignment/me` fetches only `ASSIGNMENT#<caller.userId>`.
- **Server-resolved recipient wishlists:** `GET /events/{eventId}/wishlist/recipient` checks that the event has completed its draw, resolves the caller's assignment on the server, and returns only that recipient's wishlist — preventing arbitrary wishlist probing by user ID.
- **Private directed restrictions:** `GET /events/{eventId}/restrictions/me` returns only rows where `blockerUserId === caller.userId`. Draw failures never reveal who blocked whom.
- **Safe logging & no-store caching:** API Lambda responses include `Cache-Control: no-store`. Unhandled error logs emit only `{ level, method, path, errorName }` — never assignment mappings or request bodies.
- **Atomic concurrency control:** `commitDrawTransaction` and `commitPostDrawWithdrawalTransaction` use DynamoDB `TransactWriteCommand` with `drawVersion` conditional checks to prevent race conditions during concurrent draws or withdrawals.
- **Isolated mock fallback:** In local mock mode, `privateAssignments` lives inside a private `Map` field on `MockServerDatabase` (only the current session UID is stored in `sessionStorage`).

### Known Security & Operational Limitations
- **Permissive CORS:** `amplify/backend.ts` currently sets `allowOrigins: ['*']` on the HTTP API for hackathon/sandbox convenience; this should be restricted to the deployed frontend domain in production.
- **No S3 upload pipeline:** Wishlist items use optional external `productUrl` / `imageUrl` links, and missing profile photos fall back to local SVG avatars rather than user-uploaded images.
- **Best-effort notification writes:** Draw and withdrawal notifications are written in a follow-up batch write right after the atomic DynamoDB transaction commits.
- **Sandbox retention settings:** `SecretSantaTable` uses `removalPolicy: RemovalPolicy.DESTROY` and `pointInTimeRecoveryEnabled: false` to stay clean inside the AWS Free Tier.
- **Recipient email visibility:** Once drawn, `getMyAssignment` returns the assigned recipient's email address to their giver for cross-city gift coordination.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript 5.8, Vite 6, Tailwind CSS v4 (`@tailwindcss/vite`), React Router DOM v7 |
| **Forms & Validation** | React Hook Form, `@hookform/resolvers`, Zod 3 |
| **UI, Icons & Interaction** | Lucide React, Motion (`motion/react`), `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` |
| **AWS SDK & Auth Client** | `aws-amplify` v6 (`aws-amplify/auth`), `@aws-sdk/client-dynamodb`, `@aws-sdk/lib-dynamodb` |
| **Backend & IaC** | AWS Amplify Gen 2 (`@aws-amplify/backend`, `@aws-amplify/backend-cli`), AWS CDK v2 (`aws-cdk-lib`, `constructs`), Node.js 20 Lambda |
| **Testing & Tooling** | Vitest 5, TypeScript (`tsc --noEmit`, `tsc -b`) |

---

## Running Locally

### Prerequisites
- **Node.js 20+** and **npm** (matches Lambda runtime 20 and Vite 6 / Vitest 5)
- *(Optional, for real AWS backend mode)* An AWS account and configured credentials for `npx ampx sandbox`

### 1. Clone and install dependencies

```bash
git clone https://github.com/PyaraCetamols/Secret_Santa.git
cd Secret_Santa
npm install
```

### 2. Choose your backend mode

#### Option A — Instant Local Mock Mode (default, no AWS account needed)
If `amplify_outputs.json` is not present (or if `VITE_USE_MOCKS=true`), the app automatically runs against the in-memory mock backend (`src/mocks/mockServerDb.ts`) pre-seeded with events, wishlists, restrictions, and demo accounts:

```bash
npm run dev
```

Demo quick-fill accounts available on `/login`:
- **Ananya Iyer** (Organiser) — `ananya.iyer@gmail.com` / `Winter2026!`
- **Aman Gupta** (Guest) — `aman.gupta@gmail.com` / `Winter2026!`

Demo invitation codes on `/join`: `WINTER`, `8K4P2M`, `EXPIRE`.

#### Option B — Live AWS Amplify Gen 2 Sandbox
1. Start a personal cloud sandbox (deploys Cognito, `preSignUp` Lambda, API Gateway HTTP API, `secret-santa-api` Lambda, DynamoDB `SecretSantaTable`, and generates `amplify_outputs.json`):
   ```bash
   npx ampx sandbox
   ```
2. Start the frontend dev server in another terminal:
   ```bash
   npm run dev
   ```
   `src/services/aws/amplifyConfig.ts` eagerly loads `/amplify_outputs.json` via `import.meta.glob`, so no manual `.env.local` is required.

### 3. Environment Variables

Copy `.env.example` to `.env.local` **only** if you want to override `amplify_outputs.json` or force mock mode:

| Variable | Description | Example |
| :--- | :--- | :--- |
| `VITE_USE_MOCKS` | Set to `"true"` to force the in-memory mock backend even when `amplify_outputs.json` exists. | `false` |
| `VITE_COGNITO_USER_POOL_ID` | Optional manual override for the Cognito User Pool ID (auto-filled by `amplify_outputs.json`). | `ap-southeast-2_XXXXXXXXX` |
| `VITE_COGNITO_USER_POOL_CLIENT_ID` | Optional manual override for the Cognito App Client ID (auto-filled by `amplify_outputs.json`). | `xxxxxxxxxxxxxxxxxxxxxxxxxx` |
| `VITE_API_ENDPOINT` | Optional manual override for the API Gateway HTTP API base URL (auto-filled by `amplify_outputs.json`). | `https://xxxxxxxxxx.execute-api.ap-southeast-2.amazonaws.com` |
| `TABLE_NAME` | Backend Lambda env var (injected automatically by CDK in `amplify/backend.ts` — do **not** set on the frontend). | *(managed by CDK)* |

### 4. Available Scripts

| Command | Action |
| :--- | :--- |
| `npm run dev` | Starts the Vite development server. |
| `npm run build` | Type-checks project references and builds the production bundle (`tsc -b && vite build`). |
| `npm run preview` | Serves the production build locally (`vite preview`). |
| `npm run lint` | Runs frontend TypeScript typechecking (`tsc --noEmit`). |
| `npm run typecheck:backend` | Runs backend TypeScript typechecking (`tsc -p amplify/tsconfig.json --noEmit`). |
| `npm test` | Runs the Vitest suite (`vitest run`). |

---

## Project Structure

```text
Secret_Santa/
├── amplify/
│   ├── auth/
│   │   ├── resource.ts                 # Cognito User Pool config (email, fullname, custom:city)
│   │   └── pre-sign-up/                # Auto-confirm / auto-verify preSignUp Lambda trigger
│   ├── functions/api/
│   │   ├── resource.ts                 # secret-santa-api Lambda definition (Node.js 20, 256 MB)
│   │   ├── handler.ts                  # API Gateway v2 HTTP router & JWT claim extraction
│   │   └── lib/
│   │       ├── db.ts                   # DynamoDB single-table repository & transactions
│   │       ├── service.ts              # AuthZ, events, wishlists, draw, withdrawal repair
│   │       ├── solver.ts               # Authoritative MRV backtracking matching engine
│   │       ├── errors.ts               # AppError & DynamoDB conditional error helpers
│   │       └── types.ts                # Backend record types
│   └── backend.ts                      # CDK wiring: Cognito, DynamoDB, HTTP API, JWT Authorizer
├── docs/
│   └── screenshots/                    # Desktop screenshots embedded in README.md
├── public/assets/
│   ├── avatars/                        # 12 deterministic gender-/age-neutral Christmas SVG avatars
│   └── *.svg                           # Theme illustrations (atelier-gift, storybook-village, etc.)
├── src/
│   ├── app/                            # App root, AuthProvider, DirectionProvider, React Router
│   ├── components/
│   │   ├── common/                     # Avatar, DirectionSwitcher, EventCountdownCard, Footers, States
│   │   ├── events/dashboard/           # AtelierDashboard, WorkshopDashboard, StorybookDashboard
│   │   ├── events/join/                # Themed 6-box invitation views
│   │   ├── landing/                    # Public landing pages in all 3 themes
│   │   ├── navigation/                 # DirectionShell (headers, popovers, mobile nav)
│   │   ├── notifications/              # NotificationPopover
│   │   ├── reveal/                     # Animated parcel/envelope reveal views
│   │   └── wishlist/                   # Themed wishlist editors (with dnd-kit in Workshop)
│   ├── hooks/
│   │   └── useCountdown.ts             # Multi-event countdown, formatting & carousel hook
│   ├── mocks/                          # Parity in-memory backend, seed data & mock solver
│   ├── pages/                          # Route pages (Landing, Auth, Dashboard, Event, Draw, Wishlist)
│   ├── services/
│   │   ├── aws/                        # Amplify configuration & authenticated API fetch client
│   │   └── *Service.ts                 # Typed service adapters switching AWS <-> mock mode
│   ├── styles/                         # Global + atelier.css, workshop.css, storybook.css
│   ├── types/                          # Shared frontend TypeScript domain types
│   └── utils/                          # avatars.ts (FNV-1a resolver), format.ts (event partitioning)
├── tests/backend/
│   ├── inMemoryRepo.ts                 # Test double implementing SecretSantaRepository
│   ├── serviceAndApi.test.ts           # End-to-end API handler, privacy, locking & repair tests
│   └── solver.test.ts                  # Matching constraint, impossibility & repair unit tests
├── .env.example                        # Optional frontend override variables
├── LICENSE                             # MIT License
├── package.json                        # Scripts and dependencies
└── vite.config.ts                      # Vite + React + Tailwind CSS v4 configuration
```

---

## Testing

Run the automated backend & solver test suite with `npm test` (Vitest):

- **`tests/backend/solver.test.ts` (8 tests):** Complete bijection generation, one-way and mutual/multiple restrictions, duplicate restriction handling, minimum-participant and duplicate-ID rejection, impossible matching detection, preserving unaffected assignments on unconstrained dropout, and safe repair when a healed edge is blocked by a restriction.
- **`tests/backend/serviceAndApi.test.ts` (4 tests):** End-to-end authentication/authorization/wishlist privacy/post-draw repair invariants, aborting withdrawal safely when fewer than 3 participants remain or repair is impossible, per-event wishlist read-only locking after `exchangeDate`, and blocking joins when registration is closed before or after the draw.

Frontend & backend static checks can be run with `npm run lint`, `npm run typecheck:backend`, and `npm run build`.

---

## Limitations & Future Improvements

- **Polynomial-time bipartite matching:** Replacing the `50,000`-step backtracking cap with Hopcroft–Karp / Kuhn matching (plus minimum-cost repair) would guarantee optimal feasibility detection and minimum-edit repair even on large, tightly constrained groups.
- **Pre-flight restriction checks & caps:** Adding an optional per-user block limit or checking matching feasibility privately when saving a restriction would catch deadlocks before draw time.
- **Real email delivery (Amazon SES):** Wiring transactional emails for invitations, draw completion, assignment updates after dropouts, and reminders (notifications are currently in-app only).
- **S3 presigned uploads:** Supporting direct image uploads to Amazon S3 for custom user avatars and wishlist item photos.
- **Production hardening:** Scoping API Gateway CORS `allowOrigins` to the hosted frontend origin, enabling DynamoDB point-in-time recovery, switching `RemovalPolicy` to `RETAIN`, and adding CI/CD deployment workflows.
- **Exchange day workflows:** Adding gift-shipped/delivered tracking, anonymous Q&A between giver and recipient, and an organiser "mark exchange complete" flow with reminders.

---

## Acknowledgements

- Built for **WinterHacks** by the **PyaraCetamol** team.

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.
