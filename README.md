# Villa Lumina — Luxury Real Estate Platform

A Next.js 16 real estate platform featuring a scroll-driven 3D architectural walkthrough, searchable property catalog, Google Maps pin-pointing and portfolio map explorer, private client inquiry delivery, and an authenticated admin console backed by Supabase.

## Prerequisites

- [Bun](https://bun.sh) 1.4+ (used for package management, scripts, and tests)
- A [Supabase](https://supabase.com) project (optional for local preview mode; required for persistent database & image storage)
- A Google Maps JavaScript API key (optional; embeds and interactive fallback work without one)
- An SMTP / Gmail app password for concierge inquiry emails (optional)

## Getting Started

1. **Install dependencies:**

   ```bash
   bun install
   ```

2. **Configure environment variables:**

   Copy `.env.example` to `.env` and fill in your values:

   ```bash
   cp .env.example .env
   ```

3. **Run the development server:**

   ```bash
   bun dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser.

## Environment Variables

| Variable | Required | Scope | Purpose |
| --- | --- | --- | --- |
| `USERID` | Yes (Admin) | Server | Admin login username (defaults to `admin` if unset) |
| `USERPASSWORD` | Yes (Admin) | Server | Admin login password |
| `AUTH_SECRET` | Recommended | Server | Secret (16+ chars) used to sign and verify HMAC-SHA256 `admin_session` cookies |
| `NEXT_PUBLIC_SUPABASE_URL` | For live DB | Public | Supabase project URL (`https://<ref>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | For live DB | Public | Read-only anon key used for public property reads and realtime sync |
| `SUPABASE_SERVICE_ROLE_KEY` | For live admin writes | Server | Service role key used exclusively by authenticated `/api/admin/*` routes |
| `NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET` | Optional | Public | Storage bucket name (defaults to `realestate-bucket`) |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Optional | Public | Enables Google Maps JS API, Geocoder, and custom price pins |
| `EMAIL_USER` | For emails | Server | SMTP sender email address |
| `EMAIL_PASS` | For emails | Server | SMTP / Gmail app password |
| `CONTACT_RECIPIENT_EMAIL` | For emails | Server | Concierge inbox that receives client inquiries |

## Supabase Schema & Least-Privilege Policies

Run `supabase/schema.sql` in the **Supabase Dashboard → SQL Editor** before using live database persistence.

The schema configures:

- **`public.properties` table**: Includes listing details, pricing, JSONB `specs`, `latitude`/`longitude` coordinates, and an `updated_at` trigger, plus 14 seeded properties with coordinates.
- **Least-privilege table access & RLS**:
  - `anon` and `authenticated` roles are granted `SELECT` only (`Public read access to properties` policy).
  - All `INSERT`, `UPDATE`, and `DELETE` operations are restricted to `service_role`, executed solely from verified server-side `/api/admin/*` endpoints after validating the signed `admin_session` cookie.
- **Storage bucket (`realestate-bucket`)**:
  - Public `SELECT` policy so property photos load in the catalog.
  - `INSERT`, `UPDATE`, and `DELETE` storage policies restricted to `service_role`.
- **`public.inquiries` and `public.listing_alerts` tables**:
  - Created via [supabase/schema.sql](file:///D:/vijay/realestate-next/supabase/schema.sql) with all access restricted to `service_role` (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) so visitor inquiries, notes, follow-up schedules, and saved search alert subscriptions are managed securely through server-side handlers.

> **Local fallback behavior:** When Supabase is unconfigured or a database write fails, the admin UI clearly distinguishes confirmed database saves from local browser preview state and displays unsynced `Local Only` badges and error alerts. Inquiries and listing alerts automatically fall back to an in-memory store in local/unconfigured environments.

## Visitor & Admin Capabilities

- **Visitor experience**: Saved property bookmarks (`/saved`), side-by-side comparison (`/compare`), similar-home recommendations, nearby points of interest, listing freshness, viewing appointment scheduling, listing alerts (`/api/alerts`), session-scoped recently viewed properties, and consent preferences (`/privacy`).
- **Admin tools (`/admin`)**: CRM inquiry pipeline (`/admin/inquiries`), property verification badges and stale-listing freshness review (`/admin/properties`), duplicate listing detection, drag-and-drop gallery photo reordering, nearby points of interest, and bulk CSV/JSON import, export, update, and delete actions.

## Available Scripts

| Command | Description |
| --- | --- |
| `bun dev` | Start the Next.js development server |
| `bun run build` | Build the production bundle |
| `bun start` | Start the production server |
| `bun run lint` | Run ESLint across the codebase |
| `bun test` | Run automated tests (`tests/*.test.ts`) |
| `bun run format:check` | Check Prettier formatting |
