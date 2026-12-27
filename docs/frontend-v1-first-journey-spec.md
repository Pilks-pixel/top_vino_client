# Frontend V1: Sign-in and First Study Journey

Status: implementation spec for the first integrated frontend milestone. The broader V1 roadmap remains in [the V1 product roadmap](./frontend-v1-spec.md) and [the dependency-linked ticket drafts](./frontend-v1-tickets.md). This spec refines the sign-in and first-study slices and supersedes conflicting roadmap assumptions for those slices.

## Problem Statement

The first study release needs to prove that the independently deployed frontend, authenticated API, Deck and Card creation, review scheduling, and progress view work together.

This first milestone is for synthetic accounts and isolated candidate environments. Real learners must not use it until the separate invitation, recovery, backup, cost, and launch gates in the broader roadmap are met.

## Solution

Build a phone-first, online Vite single-page app using TypeScript, TanStack Router, TanStack Query, Zod, and Hey API. Host the static frontend on Vercel, with same-origin API forwarding to the existing independently deployed backend.

The learner can sign in, create a private Deck, and add a Basic Card. During study, they reveal the answer, rate their recall, and see their progress after the Review is confirmed. The study flow supports retries, reloads, and recovery when another tab has already reviewed the Card.

The broader V1 roadmap continues to guide later features. A separate design-system session will produce focused design specs and tickets plus UI prototypes. Those prototypes are a prerequisite for production screen implementation; hosting, API-contract, and backend work can proceed in parallel.

## User Stories

1. As a learner with an invited synthetic account, I want to sign in and return to my session after reloading, so that I can use the app without repeatedly entering my password.
2. As a learner with an empty Library, I want to create a named private Deck for my study material.
3. As a learner, I want to add a Basic Card with a prompt and an answer.
4. As a learner, I want to keep my input if a save fails, so I can recover without retyping it.
5. As a learner, I want to open my Deck and choose “Study now” to study its Cards.
6. As a learner, I want to see a card prompt before revealing its answer, so that I can try to recall the answer first.
7. As a learner, I want to rate my recall only after revealing the answer, so that each Review reflects an attempt I have actually checked.
8. As a learner, I want due cards before New Cards and a consistent daily allowance, so that existing review commitments take priority and switching scope does not multiply new work.
9. As a learner, I want a submitted rating to remain visible until the backend confirms it, so that the app never tells me a Review was saved when it was not.
10. As a learner, I want an interrupted Review submission to retry with the same identity, so that a lost response does not create a duplicate Review or lose my place.
11. As a learner, I want a clear Retry action if automatic retries cannot confirm a save, so that I can recover without guessing whether the Review was recorded.
12. As a learner studying in another tab, I want the app to refresh when a card was already reviewed elsewhere, so that I do not record a second conflicting Review.
13. As a learner, I want the next eligible card to appear after a confirmed save and a clear completion screen when the queue is empty, so that the study flow has an understandable ending.
14. As a learner, I want the app to show my updated Reviews-today count after confirmation, so that I can see the work the backend saved.
15. As a learner, I want understandable loading, empty, network, and expired-session states, so that I know what happened and what to do next.
16. As a learner, I want comfortable phone controls and keyboard-accessible desktop interactions, so that I can use the same study flow on either device.
17. As a learner, I want activity dates to stay attached to the local date when each Review was made, so that a later device-timezone change does not rewrite my history.
18. As a maintainer, I want typed routes, generated API query options, runtime response validation, and a pinned API description, so that frontend navigation and data stay aligned with the backend contract.
19. As a maintainer, I want backend and frontend releases to remain compatible while deployed independently, so that either side can be released without requiring a simultaneous release.

## Implementation Decisions

### Application and delivery

- Keep the frontend and backend independently deployable and in separate repositories.
- Build the frontend as a Vite SPA with TypeScript, TanStack Router, and TanStack Query. Use TanStack Router's typed links and route definitions for client-side navigation.
- Host the static SPA on Vercel while V1 remains eligible for the free personal-use plan and the strict $0 operating limit.
- Configure a narrow Vercel external rewrite for the browser-facing `/api` path to the configured backend origin. Configure an SPA fallback so direct links and reloads load the app shell before TanStack Router selects the screen. Do not add a Next.js runtime or an arbitrary-destination proxy.
- Keep the browser on one origin for application and Better Auth requests. The backend remains the authority for authentication, authorization, study eligibility, scheduling, and persistence. Verify cookie behavior through the Vercel rewrite on the actual candidate setup before relying on it.
- The browser sends no backend URL, database credentials, mail credentials, or bearer-token secret in the frontend bundle. Do not cache authenticated API responses at the Vercel edge.

### API contract and route data

- The backend OpenAPI document is the source for frontend transport types, SDK functions, query options, and generated Zod schemas. The frontend repository keeps a saved snapshot named `backend.openapi.json`; code generation uses that snapshot, not a live API URL during each build.
- Pin the Hey API generator version. Check that regenerating from the saved snapshot produces no uncommitted generated-code changes.
- Use Hey API's TanStack Query plugin to generate typed query options and query keys. A typed deck link can preload the deck query options; the deck route and screen consume the same options and Query cache entry. Do not create a second handwritten transport/domain model.
- Generate Zod schemas from the OpenAPI contract and validate API responses at the SDK boundary. Use focused app-owned Zod schemas where learner-facing form rules or messages need more detail than the API contract.
- Keep generated query options distinct from learner-flow policy: screen behavior, cache invalidation after writes, review retries, and navigation remain application behavior built around the generated operations.
- Backend releases remain backward-compatible with the currently deployed frontend. Make additive API changes first; stage any breaking change so the old frontend continues to work until it has been replaced.

### Authentication and first-use navigation

- Reuse the existing Better Auth email/password identity and backend session. Do not add a second identity provider, public registration, or a browser-stored bearer-token scheme.
- Preserve the existing session policy: seven-day expiry with refresh on activity. Session cookies are HttpOnly and SameSite Lax, and Secure in production; confirm their behavior through the actual same-origin rewrite.
- On SPA startup, check the current session through the existing authenticated user-profile API. Show a loading state while the check is pending; protected screens must not treat an unchecked session as signed in.
- An empty Library offers a way to create a Deck. After the Deck is saved, the learner adds a Basic Card and opens the Deck details. “Study now” opens that Deck’s study queue. A returning learner with study material lands in Study.
- **Issue 3 layout:** Use Design C from the Library prototype. Start with the Deck list, then give the selected Deck the full Library workspace for its Cards and the current task. Keep an “All decks” link back to the list. This keeps the list out of the way while the learner works on one Deck. “Study now” takes the learner to Study for Reviews.
- Clear user-specific Query cache state on sign-out and account changes.
- If a session expires while a Review is pending, require sign-in and then reload the queue. Do not carry the pending submission across the sign-in boundary. If the backend saved it, it will no longer be due; if it did not, the learner can review the card again.

### Creating Decks and Cards, then studying

- Reuse the authenticated Deck and Card create operations. Save a private Deck with a name and a Basic Card with a text prompt and answer. Keep input when a save fails and show the result only after the backend confirms it. If the Deck saves and the Card does not, keep the Deck available for the learner to finish.
- The first journey studies the learner’s own Deck. The backend selects eligible, accessible, active cards and enforces the daily New Card allowance. Due cards come before New Cards; due ordering is oldest due first with deterministic ties, and New Cards use a stable order.
- The default New Card allowance is 10 per learner per local calendar day and is shared across study scopes. The backend, not a client counter, enforces it atomically. A first saved Review consumes one allowance, including a Forgot rating. Loading, revealing, abandonment, and retries consume none.
- The queue is bounded and paginated by the backend. The reviewer displays one card at a time and fetches the next batch in the background, so page boundaries are not visible to the learner. Do not load the entire Library into the browser.
- Recheck Deck Access and card eligibility when saving a Review; a card being visible earlier does not authorize a later write.

### Review submission and progress

- Show the prompt first. Reveal is a deliberate action. Only after reveal show the recall ratings: Forgot = 0, Hard = 3, Good = 4, Easy = 5. Keep the current card and selected rating visible while saving.
- Use the existing SM-2 scheduler for V1. A failed Review keeps its existing next-day scheduling behavior. Practice Repeats are outside this first journey and never create a Review.
- A logical Review has a stable retry identity. Replaying the same identity and same payload returns the original result without adding a Review, consuming another allowance, or advancing the schedule. Reusing an identity with a different card or rating returns an explicit conflict.
- Save Review history, schedule/progress, and first-review allowance consumption in one backend transaction. They either all commit or none do. Handle concurrent submissions so two tabs cannot create conflicting progress or bypass the allowance.
- While the session is active, automatically retry an uncertain submission a bounded number of times with the same request identity. If it remains unconfirmed, keep the request pending and show a Retry action. Persist only the pending review details needed to retry across a page reload; never show success before confirmation.
- If another tab or device has already reviewed the same card, explain that the card was reviewed elsewhere, refresh the queue, and continue without creating another Review.
- After a confirmed Review, advance automatically to the next eligible card. When no eligible work remains, show a completion screen with the confirmed review count and a way back to the Library.
- Refresh the Reviews-today count from saved Review history after confirmation. Retries do not increase the count more than once.

### Timezone and local study dates

- Do not add a timezone setting or timezone control to account settings in this milestone. Read the current IANA timezone from the browser and send it with study requests that need a local-day boundary.
- Store each Review's UTC `reviewedAt` instant and an immutable local study date calculated by the backend at the time the Review is saved using the request's validated timezone. Do not regroup past Reviews when a device timezone changes.
- Use immutable local study dates for historical activity and Study Streak calculations. The current device timezone determines the current local day and New Card allowance. A timezone change can affect the current allowance and the local display of future due instants, but it does not rewrite past activity.
- Keep scheduled due values as instants. A timezone change may change the displayed local date/time for a future due card; it does not move the stored due instant.

### Visual design dependency

- Keep this feature's experience text-first and content-led. Detailed design tokens, CSS architecture, typography, component treatment, and illustration use belong to a separate design-system grilling session with focused specs and tickets.
- That design work must produce UI prototypes and be accepted before production screens are implemented. Frontend scaffold, API-contract generation, hosting/rewrite configuration, and backend contract work may proceed in parallel.
- The Library layout for Issue 3 has been reviewed and accepted. The prototype establishes the layout and navigation for creating a Deck and Basic Card.
- The initial visual direction is editorial display typography with clean sans-serif text, generous spacing, minimal controls, layered atmospheric gradients, and possible subtle national-park/travel-poster-inspired background art with warm sunset or nocturnal palettes and grain. Keep this provisional until the design-system session. Image assets will be created separately by the owner.

### Product and environment boundaries

- This is an online, personal, non-commercial, invite-only beta for a small learner group. Maintain the strict $0 budget and use free provider-issued hostnames.
- Develop and prove the journey with synthetic accounts and data. The disposable sandbox must not contain retained beta learner data.
- Existing backend Deck Access rules remain authoritative. The frontend must not infer ownership from IDs or expose another learner's Library, cards, or progress.
- Cold starts and temporary unavailability are acceptable. A submitted Review must never be falsely reported as saved or silently discarded.

## Testing Decisions

- Tests should verify observable behavior through the highest practical seam, not implementation details such as individual React hooks or generated function names.
- The primary seam is a real-browser journey against an isolated synthetic backend through the Vercel-hosted Vite app and `/api` rewrite: sign in, reload the session, create a private Deck, add a Basic Card, open the Deck, reveal and rate the Card, safely retry a lost acknowledgement, and observe the saved progress count.
- The browser test also covers direct SPA deep-link/reload behavior, same-origin cookies, and clear loading, network, completion, and expired-session states. Preview deployments use synthetic data only.
- Add a frontend contract-generation check that regenerates from `backend.openapi.json` and fails if generated SDK/query options/Zod schemas are stale. Verify that a representative API response is rejected when it violates its generated Zod schema.
- Add database-backed backend integration coverage for private Deck and Card access, queue ordering/pagination, daily allowance boundaries, review idempotency, same-key payload conflicts, concurrent/stale submissions, and immutable local study dates. Extend the existing authentication-flow and review-route integration coverage rather than creating a parallel backend harness.
- Separately, use two synthetic learners and a private Deck. Verify the second learner is denied before receiving Viewer access. Grant Viewer access in the test setup, then verify the second learner can study the Deck and that each learner’s Reviews and Progress stay separate. Reuse existing access and Review tests. The first journey needs no access-request screen.
- Include a lost-acknowledgement scenario where the server commits but the client does not receive confirmation; the retry must return the original outcome and the progress count must increase once.
- Run a manual candidate-host check for cookie forwarding, login/logout, protected deep links, session expiry, and independent frontend/backend release compatibility before real learners are admitted.
- Use an isolated test database and synthetic users only. Real beta data is never used in development or test runs.

## Out of Scope

- The rest of the full V1 roadmap: invitation email, password reset/change screens, editing and deleting owned Decks and Basic Cards ([frontend #13](https://github.com/Pilks-pixel/top_vino_client/issues/13)), Topics, cloze authoring, archive/restore, full progress dashboards, and first-learner launch operations.
- Production implementation of the design system or final CSS/component library before the separate design session and prototypes are accepted.
- Offline study, offline submission queues, background synchronization, or cross-device continuation of transient reviewer state.
- Continuing a pending Review across an expired session or into another signed-in account. The learner signs in and reloads the queue; an unsaved card can be reviewed again.
- Multiple-choice cards, written practice, AI card creation/feedback, FSRS, imports/exports, uploads, rich-text authoring, or a complete WSET course library.
- Public registration, social login, collaborative editing, public deck discovery, paid access, advertising, or a purchased domain.
- Real-user onboarding or launch approval. The independent backup, email, provider eligibility, cost, recovery, and accessibility gates remain in the broader roadmap.

## Further Notes

- The existing roadmap remains the source for later V1 scope and sequencing. This spec is the detailed implementation target for the sign-in and first integrated study journey.
- Current backend inspection shows cookie-based Better Auth, an authenticated user-profile endpoint, authenticated Deck Access, and Review history. The existing due-card route does not provide the complete scoped, paginated New-and-due queue required here. Reuse the existing Deck and Card create routes. The scoped queue, safe Review retries, and local study dates still need backend work.
- Relevant prior backend test seams include the authentication-flow integration tests, review-route integration tests, review-service unit tests, and OpenAPI contract tests.
- This spec creates no application scaffold, credentials, cloud resources, or real beta data.
