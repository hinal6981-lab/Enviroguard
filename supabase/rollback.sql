-- EnviroGuard — Sub-Step 6A Rollback Script
-- WARNING: Running this script permanently drops all EnviroGuard application
-- tables and triggers in the `public` schema. Run ONLY if you intend to reset.

drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user();

drop table if exists public.alerts;
drop table if exists public.alert_thresholds;
drop table if exists public.user_preferences;
drop table if exists public.environmental_measurements;
drop table if exists public.monitoring_stations;
drop table if exists public.profiles;

drop function if exists public.handle_updated_at();
