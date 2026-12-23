-- EnviroGuard — Least-Privilege Grants for Server-Side Edge Functions (`service_role`)
-- Apply AFTER 0001–0005.
-- Preserves all RLS policies and keeps `anon` / `authenticated` strictly read-only
-- on `monitoring_stations` and `environmental_measurements`.

grant usage on schema public to service_role;

grant select, insert, update on table public.monitoring_stations to service_role;
grant select, insert, update on table public.environmental_measurements to service_role;

grant usage, select on sequence public.environmental_measurements_id_seq to service_role;
