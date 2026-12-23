# EnviroGuard — Supabase Setup Guide (Sub-Step 6A)

This guide walks you through creating a free Supabase project and connecting it to EnviroGuard. **You do not need to install the Supabase CLI to complete Sub-Step 6A.**

> **Safe unconfigured mode:** EnviroGuard continues running normally without Supabase credentials. Public environmental pages (`/`, `/map`, `/analytics`, `/alerts`, `/sensors`) keep displaying live **Open-Meteo / CAMS** modeled readings until you connect your Supabase project.

---

## Step 1: Create a Supabase Project

1. Sign in or create a free account at <https://supabase.com>.
2. Click **New project**.
3. Choose an organization, enter a project name (for example, `enviroguard`), set a strong database password (save it somewhere private), and select a region close to India (for example, **South Asia (Mumbai)** `ap-south-1`).
4. Wait 1–2 minutes for PostgreSQL provisioning to finish.

---

## Step 2: Copy Your Client-Safe Credentials

1. In your Supabase project dashboard, open **Project Settings → API** (or **Connect**).
2. Copy:
   - **Project URL** (looks like `https://xxxxxxxxxxxx.supabase.co`)
   - **Anon / Publishable Key** (`anon` `public` key)
3. In the root of this repository (`Enviroguard/`), copy `.env.example` to `.env.local`:

   ```powershell
   Copy-Item .env.example .env.local
   ```

4. Open `.env.local` and paste those two values:

   ```env
   VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-public-key-here
   ```

> **Security rule:** NEVER put your `service_role` key, `DATA_GOV_IN_API_KEY`, or `OPENAQ_API_KEY` into `.env.local` or any `VITE_` variable. Anything prefixed with `VITE_` is bundled into public browser JavaScript. `.env.local` is already ignored by `.gitignore`.

---

## Step 3: Apply the Database Migrations

### Option A — Supabase Dashboard SQL Editor (No CLI Required)

1. Open **SQL Editor → New query** in your Supabase Dashboard.
2. Open [`supabase/migrations/0001_initial_schema.sql`](./migrations/0001_initial_schema.sql), paste its full contents, and click **Run**.
3. Open **SQL Editor → New query** again.
4. Open [`supabase/migrations/0002_rls_policies.sql`](./migrations/0002_rls_policies.sql), paste its full contents, and click **Run**.
5. Open **Table Editor** and confirm all 6 tables exist with the **RLS enabled** badge:
   - `profiles`
   - `monitoring_stations`
   - `environmental_measurements`
   - `alerts`
   - `alert_thresholds`
   - `user_preferences`

### Option B — Supabase CLI (Optional, Needed Later for Edge Function Deployment)

When you reach **Sub-Step 6C** (deploying Edge Functions), you can install the Supabase CLI via npm/Scoop/winget, log in, link your project, and run:

```powershell
supabase login
supabase link --project-ref <your-project-ref>
supabase db push
```

---

## Step 4: Configure Auth Redirect URLs (For Sub-Step 6B)

In **Authentication → URL Configuration**:
- **Site URL:** `http://localhost:5173`
- **Redirect URLs:** add `http://localhost:5173/reset-password`

---

## Step 5: Deploy & Configure Edge Function Proxies (Sub-Step 6C)

Two secure server-side proxy functions are provided under `supabase/functions/`:
- `sync-cpcb-stations` — queries **data.gov.in / CPCB** (`3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69`) across all Indian States & Union Territories (supports optional `{ state }` filter)
- `sync-openaq-stations` — queries **OpenAQ API v3** (`https://api.openaq.org/v3`) across India (`countries_id=9` or optional `{ latitude, longitude, radiusKm }`)

Do **not** add these keys to `.env.local` or any `VITE_` variable. Set them as Supabase server-side secrets (via Dashboard → **Edge Functions → Secrets** or the Supabase CLI):

```powershell
supabase secrets set DATA_GOV_IN_API_KEY="your-data-gov-in-key"
supabase secrets set OPENAQ_API_KEY="your-openaq-v3-key"
supabase secrets set ALLOWED_ORIGIN="http://localhost:5173"
```

Then deploy both functions using the Supabase CLI:

```powershell
supabase functions deploy sync-cpcb-stations
supabase functions deploy sync-openaq-stations
```

*(Supabase automatically provides `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` inside Edge Functions.)*

Both functions enforce:
- `POST`-only requests (no arbitrary proxy URLs allowed)
- 15-minute cooldown between upstream syncs to respect rate limits
- India-wide coordinate validation (`6.5..37.5° N, 68.0..97.5° E`) and State/UT allowlist validation before inserting into `monitoring_stations`
- Strict separation: `coordinates_kind = 'station'` and `data_classification = 'station-observed'`

---

## Access Control Summary

| Table | `anon` (Public Visitor) | `authenticated` (Signed-In User) | `service_role` (Server Proxy) |
| --- | --- | --- | --- |
| `monitoring_stations` | Read only | Read only | Full write (verified sync) |
| `environmental_measurements` | Read only | Read only | Full write (verified sync) |
| `profiles` | No access | Read/Update own row (`role` locked) | Full access |
| `alerts` | No access | Full CRUD on own rows | Full access |
| `alert_thresholds` | No access | Full CRUD on own rows | Full access |
| `user_preferences` | No access | Full CRUD on own rows | Full access |

---

## Rollback

If you ever need to reset the database tables created in Sub-Step 6A, run [`supabase/rollback.sql`](./rollback.sql) in the SQL Editor. **Warning:** this permanently deletes all data in those tables.
