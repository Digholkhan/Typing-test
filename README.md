# TypeFlow

TypeFlow is an original, minimal typing practice app. The web client is useful in guest mode and stores test history and preferences in browser `localStorage`; an optional Express service adds accounts, synced results, leaderboards, and realtime race rooms.

## Run locally

```sh
npm install
npm run dev
```

The web app is at `http://localhost:5173`, and the API is at `http://localhost:4000`. The API uses `DATABASE_URL=file:./dev.db` by default. `npm run dev` starts both processes. For a web-only session, run `npm run dev:web`.

For a fresh backend database (Prisma runs the seed on the initial migration):

```sh
Copy-Item .env.example .env
npm run db:generate --workspace @typeflow/server
npm run db:migrate --workspace @typeflow/server
```

`npm run db:seed --workspace @typeflow/server` can also be run explicitly to add the sample user and results again.

Set a private, random `JWT_SECRET` before deploying. `WEB_ORIGIN` must exactly match the deployed frontend origin. SQLite is the local default; changing the Prisma datasource provider and `DATABASE_URL` to PostgreSQL is the intended production migration path.

## Features

- Time, word-count, quote, and Zen test modes, with 15/30/60/120-second and 10/25/50/100-word presets.
- Keystroke-sensitive typing input, live WPM/accuracy/progress, timer, error and missed-character display, expert/master options, and completion chart.
- Guest history and settings persisted locally, data JSON export/import, ten included themes, font and language selectors, and keyboard command palette (`Ctrl/⌘+K`).
- Leaderboard, stats, account, race, about, and not-found routes; service worker shell caching and a PWA manifest.
- Express REST API with Zod validation, bcrypt passwords, JWT httpOnly cookie, rate limits, secure headers, result bounds, basic timing validation, and Socket.IO race room events. Account sign-in/register and completed-result sync are connected to the web UI when the API is available.

## Workspace map

```text
apps/
  web/                 React 18, TypeScript, Vite, Tailwind, Zustand, Router
    src/components/    Command palette and UI components
    src/data/          Original text and word generator
    src/pages/          Test, settings, stats, race, leaderboard, about
    src/store/          Persisted guest state
  server/              Express, Prisma, SQLite, Socket.IO
    prisma/             Schema and seed
    src/                API and realtime server
packages/
  shared/               Domain types, Zod contracts, metric calculations
```

```mermaid
flowchart LR
  Browser[React + Vite client] --> Local[Guest localStorage]
  Browser -->|REST + httpOnly cookie| API[Express API]
  Browser <-->|Socket.IO| Race[Realtime race rooms]
  API --> Prisma[Prisma ORM]
  Prisma --> DB[(SQLite / PostgreSQL)]
  API --> Shared[Shared Zod contracts + metrics]
  Browser --> Shared
```

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start web and API together |
| `npm run dev:web` / `npm run dev:server` | Start an individual workspace |
| `npm run build` | Build shared, server, and web packages |
| `npm test` | Run shared metrics, web component, and API validation tests |
| `npm run test:e2e` | Run the 15-second Playwright Chromium guest smoke test (`npx playwright install chromium` once) |
| `npm run lint` | Type-check all workspaces |
| `npm run db:generate --workspace @typeflow/server` | Generate Prisma client |
| `npm run db:migrate --workspace @typeflow/server` | Apply local Prisma migration |
| `npm run db:seed --workspace @typeflow/server` | Insert a sample leaderboard user and results |

## API

- `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`
- `POST /results`, `GET /results?page=1&limit=20`
- `GET /stats/summary`
- `GET /leaderboard?mode=time&period=daily|weekly|alltime`
- `GET /settings`, `PUT /settings`
- `GET /quotes/random?length=short`
- `GET /health`

All data-changing API requests validate their input. Result submissions include per-key `keystrokeTimes` (milliseconds from test start) and are rejected when timing is implausible. Authenticated endpoints require the session cookie. The browser remains functional when the API is offline.

## Environment

See [.env.example](./.env.example). `VITE_API_URL` documents the frontend API origin for integrations; guest-first pages do not require it. `DATABASE_URL`, `JWT_SECRET`, `PORT`, and `WEB_ORIGIN` configure the server.

## Deploy

Deploy the repository root to Vercel with the Root Directory set to the repository root; [vercel.json](./vercel.json) builds the shared workspace and web app, publishes `apps/web/dist`, and rewrites SPA routes. Set `VITE_API_URL` to the deployed API origin if using accounts or synced features. The Express and Socket.IO server is not included in this static Vercel deployment; deploy `apps/server` to Render or Railway with build command `npm run build --workspace @typeflow/shared && npm run build --workspace @typeflow/server`, start command `npm run start --workspace @typeflow/server`, a persistent PostgreSQL database, and the environment variables above. For production database usage, switch the Prisma datasource provider from SQLite to PostgreSQL and regenerate/migrate the client. Configure CORS and Socket.IO origin to the exact frontend URL.

## Notes on scope

Guest mode, typing, local results, settings, and route-level UI run without a backend. The API supports registration/login, result persistence, stats, leaderboard, and theme settings. The race service provides room membership, readiness, server start time, and monotonic progress, but the race UI is a lightweight join/create shell. Stats and leaderboard UI currently use guest/local summaries or empty states rather than the API; account history import, password reset, and account deletion are not yet surfaced. The shipped original word pools and quote collection are intentionally compact rather than curated corpora. Treat the starter anti-cheat checks as abuse friction, not proof of honest input. PostgreSQL deployment requires switching the Prisma datasource and applying production migrations.
