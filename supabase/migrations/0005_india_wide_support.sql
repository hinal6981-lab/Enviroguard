-- EnviroGuard — India-Wide Expansion (Migration 0005)
-- Removes the Gujarat-only default on `monitoring_stations.state` and adds an
-- index to support fast state-level queries across all Indian States & UTs.
-- Non-destructive: safe to run on top of 0001–0004.

alter table public.monitoring_stations
  alter column state set default 'Unknown';

create index if not exists idx_monitoring_stations_state_kind
  on public.monitoring_stations (state, coordinates_kind);
