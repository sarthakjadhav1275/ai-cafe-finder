# Roastline — AI Cafe Finder

Describe your vibe and setup in plain English and get Mumbai cafes matched on **noise**, **Wi-Fi**, **outlets**, **seating**, and **accepted friends' picks** — built with **Next.js 15**, **PostgreSQL (Prisma)**, **NextAuth**, **Leaflet + OpenStreetMap**, **Tailwind CSS v4**, and optional **OpenAI Responses API** integration (`store: false`).

Roastline never passes raw model JSON into a database query: every extracted filter flows through `cleanFilters()` first, clipping ratings to `[1, 5]`, rejecting booleans-as-integers, filtering allowlisted vibes/seating, and dropping unknown keys with explicit warnings. Friends' recommendations count **once per friend** (capped at `+0.30`) and stay isolated behind both **PostgreSQL Row-Level Security (`prisma/rls.sql`)** and API friendship scoping.

![Roastline Demo Walkthrough](./docs/demo/roastline-demo.gif)

> Full HD walkthrough video: [`docs/demo/roastline-demo.mp4`](./docs/demo/roastline-demo.mp4) (1280×720 H.264, recorded with Playwright)

## Screenshots

| Landing | Discover (Airbnb-Style Search Pill + Split Map) |
| --- | --- |
| ![Landing Page](./docs/screenshots/01-landing.png) | ![Discover Cafes](./docs/screenshots/02-discover.png) |

| Slide-Over "How Matched" Drawer | Cafe Listing & 3-Photo Mosaic |
| --- | --- |
| ![How Matched Drawer](./docs/screenshots/03-how-matched-drawer.png) | ![Cafe Detail](./docs/screenshots/04-cafe-detail.png) |

| Saved Wishlist | Filter Validator Lab |
| --- | --- |
| ![Saved Cafes](./docs/screenshots/05-saved.png) | ![Filter Validator Lab](./docs/screenshots/06-validator-lab.png) |

## Key Features

- **Natural-language vibe search + audit trail:** Turns sentences like *"Quiet cozy cafe with sofa seating, fast wifi and outlets for studying"* into structured filters via opt-in OpenAI (`store: false`) or the deterministic local fallback parser, displaying **Raw → Cleaned** JSON and warnings right above results.
- **Interactive Filter Validator Lab (`/validator`):** Paste adversarial JSON (out-of-range ratings, boolean-as-integer traps, unknown keys, SQL-like strings) to inspect live sanitization and dropped cafes.
- **"Why this cafe" explanations:** Every result card explains matched vibes, Wi-Fi/noise thresholds, outlet availability, seating match, deterministic use-case labels (`studying`, `working`, `dates`), and deduplicated friend boost.
- **Live OpenStreetMap + Leaflet map:** Zero API key required; color-coded pins distinguish friend picks, standard matches, and the selected cafe, synced with list cards.
- **Friend-scoped privacy & RLS:** PostgreSQL Row-Level Security (`prisma/rls.sql`, Supabase-compatible) plus matching API guards keep `PRIVATE` drafts and non-friend recommendations invisible.

## Quick Start

### Windows (one click)
Double-click [`start.bat`](./start.bat). It will:
1. Auto-create `.env` from `.env.example` with a random `NEXTAUTH_SECRET`.
2. Start `cafe-finder-postgres` (PostgreSQL 16 on port **`5433`**) via Docker Compose.
3. Run `prisma generate`, `prisma db push --skip-generate`, apply `prisma/rls.sql`, and run idempotent `prisma/seed.ts`.
4. Launch `next dev` on port `3000` (or `3002` if `3000` is occupied) and open your browser.

### Manual Setup
```bash
pnpm install
cp .env.example .env      # set NEXTAUTH_SECRET
docker compose up -d
pnpm prisma generate
pnpm prisma db push --skip-generate
psql "$DATABASE_URL" -f prisma/rls.sql
pnpm tsx prisma/seed.ts
pnpm dev
```

### Demo Accounts (Password: `CafePass123!`)
| Account | Email | Purpose |
| --- | --- | --- |
| Maya Patel (primary) | `maya@roastline.local` | Accepted friends with `@ann` and `@bo`; sees 7 picks (own + friends' `FRIENDS` picks) |
| Ann Verma | `ann@roastline.local` | Has `FRIENDS` picks + 1 `PRIVATE` draft (hidden from Maya) |
| Bo Kulkarni | `bo@roastline.local` | Accepted friend of Maya |
| Rohan Desai (privacy check) | `stranger@roastline.local` | **Not** friends with Maya; sees only his own 1 pick (0 friend leaks) |

*All 18 Mumbai cafes in `prisma/seed.ts` are synthetic demo data (not scraped from Google Places).*

## Lab 4 Deterministic Rules Mapping

Implemented in [`src/lib/cafe-rules.ts`](./src/lib/cafe-rules.ts) mirroring `cafe_ai_lab.py`:

| Rule | Function | Behavior |
| --- | --- | --- |
| Filter sanitization | `cleanFilters(raw)` | Strict int checks for `noise_max`/`wifi_min` (rejects booleans/strings/floats, clips `[1, 5]`), strict boolean `outlets`, allowlisted `vibe` (`cozy`, `quiet`, `lively`, `minimal`) & `seating` (`bar`, `table`, `sofa`, `outdoor`), drops unknown keys with warnings. |
| Use-case labels | `computeLabels(cafe)` | `studying` (`wifi >= 4 && noise <= 2 && outlets`), `working` (`wifi >= 4 && outlets`), `dates` (`"cozy"` and `2 <= noise <= 3`). |
| Hard filters & ranking | `rankCafes(cafes, filters)` | Drops cafes with `"no outlets"`, `"too loud"`, or `"slow wifi"`; scores `vibeFit + min(0.1 * uniqueFriends, 0.3)` (each friend counted once). |
| Deduplication at DB | `Recommendation` | `@@unique([userId, cafeId])` enforces one recommendation per friend per cafe. |

## Row-Level Security (Verified Two-User Isolation)

Applied in [`prisma/rls.sql`](./prisma/rls.sql) and verified directly under a non-superuser PostgreSQL role (`rls_test_reader`) inside a rolled-back transaction:
- As `maya@roastline.local` → **`7`** rows visible (own 1 + accepted friends' `FRIENDS` 6; **0** private drafts, **0** stranger picks)
- As `stranger@roastline.local` → **`1`** row visible (own only; **0** friend leaks)
- As unauthenticated (`NULL`) → **`0`** rows visible

For Supabase hosting, swap `app_current_user_id()` in `prisma/rls.sql` to `auth.uid()::text`.

## Limits, Costs & Third-Party Notes

- **OpenAI:** Optional & opt-in (`aiDataConsent` defaults to `false`). Live calls always pass `store: false` and respect `AI_DAILY_LIMIT` (default `50`/UTC day/user). Queries are SHA-256 cached; cached and local-parser runs do not consume quota.
- **Maps:** Uses **Leaflet + OpenStreetMap** out of the box (zero API key required). If you add Google Maps/Places later (free monthly caps: 10,000 Essentials, 5,000 Pro, 1,000 Enterprise), check Google's Places API terms before sending Places content to any model.
- **Supabase pausing:** Free Supabase projects pause after ~7 days idle; configure a lightweight keep-alive ping to `/api/health` before sharing a permanent public demo link.

## Verification & Evals

```bash
pnpm prisma validate
pnpm typecheck
pnpm lint          # eslint . (0 errors, 0 warnings)
pnpm test          # 19/19 Vitest unit & security tests
pnpm eval          # 20/20 NL parser & adversarial filter eval (100.0%, threshold >= 90%)
pnpm build
```

See [`PRIVACY.md`](./PRIVACY.md) for data-handling details and [MIT License](./LICENSE).
