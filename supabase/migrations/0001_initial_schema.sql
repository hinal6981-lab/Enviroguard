-- EnviroGuard — Sub-Step 6A: Initial Relational Database Schema
-- Compatible with PostgreSQL 15+ on Supabase.
-- Apply this file FIRST, followed by 0002_rls_policies.sql.

-- Enable pgcrypto for gen_random_uuid() (usually enabled on Supabase)
create extension if not exists pgcrypto;

-- Helper trigger function to maintain updated_at timestamps consistently
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- =============================================================================
-- 1. profiles
-- Private user account metadata linked 1:1 with Supabase auth.users.
-- =============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  email text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.handle_updated_at();

-- Automatically create a profile row when a new user signs up via Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(coalesce(new.email, ''), '@', 1)),
    'user'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- =============================================================================
-- 2. monitoring_stations
-- Verified physical stations (CPCB/GPCB, OpenAQ v3) AND regional model reference
-- points are explicitly distinguished by `coordinates_kind`.
-- Never insert fabricated station IDs or fake coordinates here.
-- =============================================================================
create table if not exists public.monitoring_stations (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider in ('cpcb', 'openaq', 'open-meteo-ref')),
  external_station_id text not null,
  station_code text,
  name text not null,
  city text not null,
  state text not null default 'Gujarat',
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  coordinates_kind text not null check (coordinates_kind in ('station', 'region-reference')),
  status text not null default 'unknown' check (status in ('active', 'inactive', 'maintenance', 'unknown')),
  source_metadata jsonb not null default '{}'::jsonb,
  last_verified_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint uq_monitoring_stations_provider_ext unique (provider, external_station_id)
);

create index if not exists idx_monitoring_stations_state_city
  on public.monitoring_stations (state, city);

create index if not exists idx_monitoring_stations_kind
  on public.monitoring_stations (coordinates_kind);

drop trigger if exists trg_monitoring_stations_updated_at on public.monitoring_stations;
create trigger trg_monitoring_stations_updated_at
  before update on public.monitoring_stations
  for each row
  execute function public.handle_updated_at();

-- =============================================================================
-- 3. environmental_measurements
-- Normalized pollutant & weather readings tied to a station or reference point.
-- `data_classification` strictly separates 'station-observed' from 'modeled'.
-- =============================================================================
create table if not exists public.environmental_measurements (
  id bigserial primary key,
  station_id uuid not null references public.monitoring_stations (id) on delete cascade,
  pollutant text not null check (
    pollutant in ('us_aqi', 'cpcb_aqi', 'pm2_5', 'pm10', 'no2', 'so2', 'co', 'o3', 'humidity')
  ),
  value double precision,
  unit text not null,
  measured_at timestamptz not null,
  fetched_at timestamptz not null default timezone('utc', now()),
  provider text not null,
  data_classification text not null check (data_classification in ('station-observed', 'modeled')),
  source_metadata jsonb not null default '{}'::jsonb,
  constraint uq_measurements_unique_reading unique (station_id, pollutant, measured_at, provider)
);

create index if not exists idx_measurements_station_time
  on public.environmental_measurements (station_id, measured_at desc);

create index if not exists idx_measurements_pollutant_time
  on public.environmental_measurements (pollutant, measured_at desc);

create index if not exists idx_measurements_classification
  on public.environmental_measurements (data_classification);

-- =============================================================================
-- 4. alerts
-- Per-user persisted alert states (read/unread/dismissed) synchronized across
-- devices once authenticated. Deduplicated per user via `dedup_key`.
-- =============================================================================
create table if not exists public.alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  dedup_key text not null,
  station_id uuid references public.monitoring_stations (id) on delete set null,
  location_name text not null,
  pollutant text not null,
  measured_value double precision not null,
  unit text not null,
  threshold_value double precision not null,
  threshold_source text not null,
  severity text not null check (severity in ('Low', 'Moderate', 'High', 'Critical')),
  alert_type text not null check (alert_type in ('model-based', 'station-observed')),
  source_name text not null,
  measured_at timestamptz not null,
  is_read boolean not null default false,
  is_dismissed boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint uq_alerts_user_dedup unique (user_id, dedup_key)
);

create index if not exists idx_alerts_user_active_time
  on public.alerts (user_id, is_dismissed, measured_at desc);

drop trigger if exists trg_alerts_updated_at on public.alerts;
create trigger trg_alerts_updated_at
  before update on public.alerts
  for each row
  execute function public.handle_updated_at();

-- =============================================================================
-- 5. alert_thresholds
-- User-configurable application alert thresholds (separate from official AQI
-- standards). Strictly ordered: 0 < low < moderate < high < critical.
-- =============================================================================
create table if not exists public.alert_thresholds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  pollutant_id text not null check (
    pollutant_id in ('us-aqi', 'pm25', 'pm10', 'no2', 'so2', 'co', 'o3')
  ),
  unit text not null,
  low_value double precision not null,
  moderate_value double precision not null,
  high_value double precision not null,
  critical_value double precision not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint uq_alert_thresholds_user_pollutant unique (user_id, pollutant_id),
  constraint chk_alert_thresholds_order check (
    low_value > 0
    and low_value < moderate_value
    and moderate_value < high_value
    and high_value < critical_value
  )
);

drop trigger if exists trg_alert_thresholds_updated_at on public.alert_thresholds;
create trigger trg_alert_thresholds_updated_at
  before update on public.alert_thresholds
  for each row
  execute function public.handle_updated_at();

-- =============================================================================
-- 6. user_preferences
-- Per-user workspace & notification preferences (one row per authenticated user).
-- =============================================================================
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  default_regions text[] not null default array['vapi', 'ankleshwar', 'vatva', 'vadodara']::text[],
  default_history_range text not null default '7d' check (default_history_range in ('24h', '7d', '30d')),
  notifications_enabled boolean not null default true,
  settings_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_user_preferences_updated_at on public.user_preferences;
create trigger trg_user_preferences_updated_at
  before update on public.user_preferences
  for each row
  execute function public.handle_updated_at();
