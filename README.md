# top_vino_client

Phone-first Vite single-page app for Top Vino learners. It is built and deployed independently of the API ([top_vino_backend](https://github.com/Pilks-pixel/top_vino_backend)). Plans live in [docs/](./docs).

## Local development

For initial setup, follow the [backend setup](https://github.com/Pilks-pixel/top_vino_backend#local-development) and run `npm ci` in the client directory. Set `FRONTEND_URL=http://localhost:5173` in the backend `.env` so the backend accepts sign-in requests from Vite.

1. If PostgreSQL is stopped, run `docker compose up -d postgres` from the backend directory. Docker keeps the database between sessions.
2. With PostgreSQL running, run `npx prisma migrate deploy` from the backend directory when setting up a fresh database or after pulling new migrations. Then run `npm run dev` from the same directory to start the API on port `8000`.
3. In a separate terminal, start Vite from the client directory with `npm run dev -- --strictPort`.

4. Open `http://localhost:5173` and sign in with a local test account. If you need one, follow the [local test data guide](https://github.com/Pilks-pixel/top_vino_backend/blob/main/docs/api-reference.md#local-development-seed-fixture).

Vite forwards `/api` requests to `http://localhost:8000`, so the browser uses the same address for the app and its session cookie.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server. |
| `npm run build` | Typecheck and build the static app into `dist/`. |
| `npm test` | Run the tests (Vitest, jsdom). |
| `npm run check-types` | Typecheck only. |
| `npm run lint` | Lint with ESLint (TypeScript and React Hooks rules). |
| `npm run format` / `npm run format:check` | Format with Prettier, or check formatting only. |
| `npm run generate` | Regenerate `src/api/generated` from `backend.openapi.json`. |
| `npm run check:generated` | CI check: regenerates `src/api/generated` in place and fails if it changed. |

`npm install` sets up a Husky pre-commit hook, as in the backend. The hook runs `npm run check-types`, then lint-staged, which runs ESLint and Prettier on the staged files. Generated code, the OpenAPI snapshot and Markdown are not formatted.

Requires Node 22.22.1 or later (lint-staged's minimum). Type-checking and builds use TypeScript 7.0.2 through the `typescript-native` npm alias. The type-check script invokes that compiler directly because both packages provide a `tsc` executable. Hey API and ESLint use TypeScript 6.0.3 for its JavaScript compiler API.

## API contract

[backend.openapi.json](./backend.openapi.json) is a saved snapshot of the backend's `/openapi.json`. [openapi-ts.config.ts](./openapi-ts.config.ts) feeds it to a pinned [Hey API](https://heyapi.dev) generator, which writes transport types, SDK operations, TanStack Query options and keys, and Zod schemas to `src/api/generated`. Builds never fetch a live API, and the generated code is committed and never edited by hand.

SDK operations validate JSON responses with the generated Zod schemas. The runtime config parses success bodies as JSON regardless of Content-Type, so an SPA fallback page fails at the SDK boundary. The client also rejects empty successes such as a 204. The backend's own pages (`getRoot`, `getApiReference`, `getRobotsGuidance`) need `parseAs: "text"` per call.

The SDK and generated Query options reject with `ApiError` by default. It carries the HTTP `status` when a response arrived and the original failure as `cause`. Use `message` and `details` for display. They come from an error body that passes `zErrorResponse` validation. Other failures use a generic message, including HTML proxy pages.

| Kind | Failure |
| --- | --- |
| `unauthenticated` | HTTP 401 |
| `forbidden` | HTTP 403 |
| `not-found` | HTTP 404 |
| `conflict` | HTTP 409 |
| `rate-limited` | HTTP 429 |
| `bad-request` | HTTP 400 and other 4xx responses |
| `unavailable` | HTTP 5xx |
| `network` | No response |
| `contract` | A success response that fails parsing or validation |

The app's Query client makes up to three retries for `network` and `unavailable`. All other failures stop after the first attempt.

To pick up a backend change:

1. Replace `backend.openapi.json` with the backend's current `/openapi.json`.
2. Run `npm run generate` and commit the snapshot and generated code together.

CI runs `npm run check:generated`, which regenerates from the snapshot and fails if anything differs.

Running it locally changes your working tree. It overwrites `src/api/generated` in place, so hand edits there are lost and extra files are deleted. After a failure, the folder already holds the fresh output, ready to review and commit.

The generated client calls the API under `/api`. Vite forwards these requests during development. Vercel uses its own routing rules for deployed builds.

## Structure

- `src/app/`: the app boundary. Router, route table, `QueryClient` and providers.
- `src/features/<feature>/`: one folder per feature, with its screens and tests together. Features call the API only through feature-owned services built on the generated query options, never from rendering components.
  - Each feature's `index.ts` is its public entry point. Export only what outside callers use, and import the feature folder rather than individual files. Inside a feature, import files directly.
  - Features do not import one another. Keep route registration and cross-feature orchestration in `src/app/`.
- `src/api/generated/`: generated transport. Features and screens do not import it directly.
- Shared UI belongs in a shared folder only once a second feature needs it.

## Styling

[`src/index.css`](./src/index.css) defines the CSS variables from the [Top Vino design guide](./DESIGN.md) and applies the base palette, typography, control sizing and keyboard focus. DM Sans, Roboto Slab and PT Serif are bundled locally. Keep shell and feature styles in colocated `.module.css` files and use the shared variables there instead of repeating their values. Share a stylesheet within a feature when multiple screens use it; don't import another feature's stylesheet.

## Synthetic learner session

The app checks the backend profile before showing Library or Study. Library is
the first destination for learners without study material. Returning learners
with active Basic Cards open Study at `/study`. Signed-in deep links keep
their destination. From a Deck's details, **Study now** opens that Deck's
queue using the browser's current timezone. The reviewer displays one prompt
and fetches the next batch in the background without showing a page control.

To package the static SPA for a Vercel Hobby candidate, set
`CANDIDATE_BACKEND_ORIGIN` to the isolated HTTPS backend origin and run
`npm run build:vercel`. The output is `.vercel/output`, suitable for
`vercel deploy --prebuilt` from the linked candidate project. Use a candidate
preview with synthetic data and keep usage within the $0 limit. Configure the
frontend origin as a trusted origin in the candidate backend. Keep Better Auth
session settings and cookie handling on the backend, and serve API responses
with `Cache-Control: private, no-store`. The Vercel output keeps the upstream
origin in routing metadata and bypasses external rewrite caching for `/api`.

Install the browser with `npx playwright install chromium --only-shell`, then
run `npm run test:smoke` for local browser coverage with a synthetic API
fixture, including creating a Deck and Basic Card and starting study.
To run the session smoke test against an isolated hosted candidate, set
`SMOKE_APP_URL`, `SMOKE_EMAIL`, `SMOKE_PASSWORD`, `SMOKE_SECOND_EMAIL`, and
`SMOKE_SECOND_PASSWORD` in the test process environment. The hosted run also
checks the session cookie attributes, lifetime on issuance, and profile
response cache headers.
