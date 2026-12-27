# Privacy & Data Handling — Roastline (AI Cafe Finder)

## What is stored
- **Account info:** name, email, public handle, city, bcrypt-hashed password, and `aiDataConsent` preference.
- **Friend graph:** friendship requests and statuses (`PENDING`, `ACCEPTED`, `DECLINED`).
- **Recommendations & saved cafes:** your cafe notes, tags (`studying`, `working`, `dates`), visibility (`FRIENDS` or `PRIVATE`), and bookmarked cafes.
- **Search audit logs:** query hash, parser mode (`openai`, `rule-fallback`, `manual-validator`), raw/cleaned filter JSON, validator warnings, match/drop counts, and token cost estimates.

All demo cafes in `prisma/seed.ts` are **synthetic Mumbai demo data** (not scraped from Google Places).

## What is sent to OpenAI (opt-in only)
- Live OpenAI requests run **only** when `aiDataConsent` is enabled **and** `OPENAI_API_KEY` is configured.
- Requests always pass `store: false` to the OpenAI Responses API so OpenAI does not store request logs for model training.
- Only the **single search sentence** you submit is sent.
- **Never sent:** passwords, emails, friend lists, private notes, saved cafes, or raw database rows.
- When consent is off or no API key is configured, Roastline runs its deterministic local parser (`src/lib/nl-parser.ts`) so zero data leaves your server.

## Friend privacy & Row-Level Security (RLS)
- Recommendations marked `PRIVATE` are visible only to their author.
- Recommendations marked `FRIENDS` are visible only to their author and users with an `ACCEPTED` friendship.
- Enforced at **both** layers:
  1. Application queries (`src/lib/cafe-query.ts`, `src/lib/friendships.ts`)
  2. PostgreSQL Row-Level Security policies (`prisma/rls.sql`), compatible with Supabase by replacing `app_current_user_id()` with `auth.uid()::text`.

## Third-party map & hosting limits
- **Maps:** Default interactive map uses **Leaflet + OpenStreetMap** with zero API key needed. If you later integrate Google Maps/Places (free monthly caps: 10,000 Essentials, 5,000 Pro, 1,000 Enterprise), review Google's Places API terms before sending Places data to any LLM.
- **Supabase pausing:** Free Supabase projects pause after ~7 days of database inactivity. Add a lightweight keep-alive ping to `/api/health` or upgrade before sharing a permanent public demo link.

## How to delete your data
Go to **Settings → Danger zone**, type `DELETE`, and click **Delete account**. This cascades deletion across your friendships, recommendations, saved cafes, and search analysis records.
