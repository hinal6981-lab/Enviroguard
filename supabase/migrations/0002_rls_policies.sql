-- EnviroGuard — Sub-Step 6A: Row Level Security (RLS) Policies
-- Apply AFTER 0001_initial_schema.sql.
-- Never disable RLS on these tables in production.

-- Enable RLS on all six application tables
alter table public.profiles enable row level security;
alter table public.monitoring_stations enable row level security;
alter table public.environmental_measurements enable row level security;
alter table public.alerts enable row level security;
alter table public.alert_thresholds enable row level security;
alter table public.user_preferences enable row level security;

-- =============================================================================
-- 1. profiles — users can only read/update their own profile (no role escalation)
-- =============================================================================
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id and role = 'user');

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

-- =============================================================================
-- 2. monitoring_stations — public read; server-side service_role write only
-- =============================================================================
drop policy if exists "monitoring_stations_public_read" on public.monitoring_stations;
create policy "monitoring_stations_public_read"
  on public.monitoring_stations
  for select
  to anon, authenticated
  using (true);

-- Explicit protection: no INSERT/UPDATE/DELETE policies are granted to `anon`
-- or `authenticated`. Trusted Supabase Edge Functions using `service_role`
-- bypass RLS for verified ingestion only.

-- =============================================================================
-- 3. environmental_measurements — public read; server-side service_role write only
-- =============================================================================
drop policy if exists "environmental_measurements_public_read" on public.environmental_measurements;
create policy "environmental_measurements_public_read"
  on public.environmental_measurements
  for select
  to anon, authenticated
  using (true);

-- No client INSERT/UPDATE/DELETE policies are granted.

-- =============================================================================
-- 4. alerts — strictly owner-scoped CRUD for authenticated users
-- =============================================================================
drop policy if exists "alerts_select_own" on public.alerts;
create policy "alerts_select_own"
  on public.alerts
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "alerts_insert_own" on public.alerts;
create policy "alerts_insert_own"
  on public.alerts
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "alerts_update_own" on public.alerts;
create policy "alerts_update_own"
  on public.alerts
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "alerts_delete_own" on public.alerts;
create policy "alerts_delete_own"
  on public.alerts
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- =============================================================================
-- 5. alert_thresholds — strictly owner-scoped CRUD for authenticated users
-- =============================================================================
drop policy if exists "alert_thresholds_select_own" on public.alert_thresholds;
create policy "alert_thresholds_select_own"
  on public.alert_thresholds
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "alert_thresholds_insert_own" on public.alert_thresholds;
create policy "alert_thresholds_insert_own"
  on public.alert_thresholds
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "alert_thresholds_update_own" on public.alert_thresholds;
create policy "alert_thresholds_update_own"
  on public.alert_thresholds
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "alert_thresholds_delete_own" on public.alert_thresholds;
create policy "alert_thresholds_delete_own"
  on public.alert_thresholds
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- =============================================================================
-- 6. user_preferences — strictly owner-scoped CRUD for authenticated users
-- =============================================================================
drop policy if exists "user_preferences_select_own" on public.user_preferences;
create policy "user_preferences_select_own"
  on public.user_preferences
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "user_preferences_insert_own" on public.user_preferences;
create policy "user_preferences_insert_own"
  on public.user_preferences
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "user_preferences_update_own" on public.user_preferences;
create policy "user_preferences_update_own"
  on public.user_preferences
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "user_preferences_delete_own" on public.user_preferences;
create policy "user_preferences_delete_own"
  on public.user_preferences
  for delete
  to authenticated
  using (auth.uid() = user_id);
