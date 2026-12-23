-- EnviroGuard — Sub-Step 6A: Least-Privilege Table Grants
-- Apply AFTER 0001_initial_schema.sql and 0002_rls_policies.sql.
--
-- Why this migration is needed:
-- PostgreSQL enforces BOTH table-level GRANT privileges AND Row Level Security
-- (RLS). Newer Supabase projects may not auto-grant SELECT/INSERT/UPDATE/DELETE
-- to `anon` / `authenticated` on new tables in `public`, causing HTTP 401
-- (42501 permission denied) even when RLS policies exist.
--
-- Security notes:
-- - No GRANT ALL is used.
-- - RLS stays enabled and all existing policies from 0002_rls_policies.sql remain intact.
-- - `anon` gets NO access to personal user tables.
-- - Neither `anon` nor `authenticated` receives write access to
--   `monitoring_stations` or `environmental_measurements` (service_role only).

-- 1. Schema usage so PostgREST can resolve tables in `public`
grant usage on schema public to anon, authenticated;

-- 2. Public environmental data — read-only for both anonymous and signed-in users
grant select on table public.monitoring_stations to anon, authenticated;
grant select on table public.environmental_measurements to anon, authenticated;

-- 3. User profile — signed-in users only (no DELETE; RLS restricts to own row & locks role)
grant select, insert, update on table public.profiles to authenticated;

-- 4. Personal alert & workspace tables — signed-in users only (RLS restricts to own user_id)
grant select, insert, update, delete on table public.alerts to authenticated;
grant select, insert, update, delete on table public.alert_thresholds to authenticated;
grant select, insert, update, delete on table public.user_preferences to authenticated;
