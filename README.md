# Secret Santa, Sorted

A festive, privacy-first Secret Santa web application built with React, TypeScript, Vite, Tailwind CSS, React Router, Motion, React Hook Form + Zod, Lucide React, and dnd-kit.

The application faithfully preserves all **three separate visual directions** from `christmas-directions.canvas`:
- **Direction A — The Gift Atelier** (`atelier`): Warm ivory paper (`#F4EBDC`), paper surfaces (`#FBF5E8`), evergreen (`#17402C`), cranberry (`#9E2B33`), antique gold (`#B08A4A`), Playfair Display + Work Sans + Caveat typography, double-ruled dividers, wax seals, and ledger margin lines.
- **Direction B — North Pole Workshop** (`workshop`): Deep festive green (`#0B4A34`), cream surfaces (`#FBF1DC`), cranberry (`#D72C3F`), gold (`#F5B940`), Fredoka + Nunito Sans + Caveat typography, 3D parcel shelf, drag-and-drop corkboard wishlist, confetti bursts, and airmail join card.
- **Direction C — A Christmas Storybook** (`storybook`): Midnight blue winter sky (`#0A1220`), warm cream sheets (`#F4E7CF`), champagne gold (`#E3C07F`), Fraunces + Karla + Caveat typography, arched village window, diamond-cornered wishlist parchment, and starlight envelope reveal.

Use the floating **A / B / C / Theme** switcher in the bottom-right corner at any time to evaluate every screen in all three directions independently.

---

## Setup & Running Locally

```bash
npm install
npm run dev
```

Build & typecheck:

```bash
npm run lint
npm run build
```

---

## Implemented Routes & Features

1. **`/` (`LandingPage` / `HomeRoute`)** — Public landing page rendered in all three themes (`AtelierLanding`, `WorkshopLanding`, `StorybookLanding`) for unauthenticated visitors with Hero, How It Works, Features, Christmas Story, Privacy & Trust, CTA, and `FullFooter`. Authenticated users visiting `/` are automatically redirected to `/dashboard`.
2. **`/login` (`LoginPage`)** — Email/password login, show/hide password toggle, forgot-password flow, Zod validation, demo quick-fill credentials, redirect preservation, and `MinimalFooter`.
3. **`/signup` (`SignupPage`)** — Account registration with password strength & match validation, loading/success states, redirect handling, and `MinimalFooter`.
4. **`/dashboard` (`DashboardPage`)** — Faithful reproductions of all 3 canvas Dashboard artboards, live countdown clocks, notifications popover (with outside-click & `Escape` close), empty state, `CompactFooter`, and working event/wishlist/reveal links.
5. **`/create-event` (`CreateEventPage`)** — Validated event creation (budget range, currency, registration deadline <= exchange date, location, Draft or Open Registration).
6. **`/join` & `/join/:inviteCode` (`JoinEventPage`)** — Faithful reproduction of Workshop Join Event + extended Atelier & Storybook invitations, 6-box code entry, valid/invalid/expired/already-joined states, and unauthenticated sign-in prompt. Demo codes: `WINTER`, `8K4P2M`, `EXPIRE`.
7. **`/events/:eventId` (`EventDashboardPage`)** — Full 6-tab event workspace:
   - **Overview**: Status, dates, budget, actions, invite sharing, and withdrawal confirmation modal.
   - **Participants**: Guest list, copyable invite link, pre-draw organiser guest management (never shows assignments).
   - **Restrictions**: Searchable directed blocks (`A blocks B`), private per participant.
   - **Draw**: Organiser readiness checks, registration close toggle, confirmation step, and constraint-aware draw execution.
   - **Settings**: Role-aware organiser-only configuration.
   - **Activity Log**: Non-sensitive milestone feed.
8. **`/events/:eventId/wishlist` (`WishlistPage`)** — Faithful reproductions of all 3 Wishlist artboards with add, edit, delete (with Undo), priority rating, and drag-and-drop reordering (`dnd-kit`). Navigation links resolve dynamically to the authenticated member's own event(s).
9. **`/events/:eventId/draw` (`DrawPage`)** — Organiser draw controls before matching; faithful reproductions of all 3 Reveal animations after the draw.
10. **`/events/:eventId/my-assignment` (`MyAssignmentPage`)** — Private view of your assigned recipient and their permitted wishlist items.

### Navigation, Footers & Theme Controls
- **Clickable Home Logo:** The brand mark/logo across all three themes navigates to `/` (landing page when signed out, `/dashboard` when signed in) with theme-matched hover, focus, and keyboard (`Enter`/`Space`) feedback.
- **Theme-Aware Footers (`src/components/common/SiteFooters.tsx`):** `FullFooter` on `/`, `MinimalFooter` on `/login` and `/signup`, and `CompactFooter` across all authenticated pages, including accessible `Privacy Policy` and `Terms` modal dialogs.
- **Popovers & Theme Selector:** Notification, Profile, and Theme Selector (`DirectionSwitcher`) panels all support outside-click dismissal, `Escape` key closing, and responsive layouts across all three themes.

---

## Privacy & AWS Integration Architecture

All data access goes through typed service contracts in `src/services/contracts.ts`:
- `src/services/authService.ts` → Replace with **Amazon Cognito** (`aws-amplify/auth`).
- `src/services/eventService.ts`, `participantService.ts`, `restrictionService.ts`, `wishlistService.ts`, `drawService.ts`, `notificationService.ts` → Replace mock adapters (`src/mocks/mockServerDb.ts`) with **AWS AppSync / API Gateway + AWS Lambda + Amazon DynamoDB**.

**Privacy Guarantees Designed into the Frontend:**
- No full giver-to-recipient assignment mapping type or state exists in React state, `localStorage`, or `sessionStorage`.
- `drawService.getMyAssignment(eventId)` returns only the authenticated participant's single recipient.
- `wishlistService.getAssignedRecipientWishlist(eventId)` is gated to post-draw only and resolves the recipient server-side.
- Draw matching (`src/mocks/mockDrawSolver.ts`) and post-draw withdrawal repair live inside the encapsulated mock backend (`src/mocks/mockServerDb.ts`), never in UI components.

---

## Known Frontend-Only Limitations

- Authentication, emails, notifications, and database mutations run against an in-memory mock backend (`src/mocks/mockServerDb.ts`) until connected to AWS Cognito, Lambda, and DynamoDB.
- Uploaded product images use external product links / avatar URLs rather than S3 presigned uploads.
