import { computeFreshness } from '@/services/airQuality/aqiScale'
import { isSupabaseConfigured, supabase } from '@/lib/supabaseClient'
import type { FreshnessStatus } from '@/types/airQuality'

export type OfficialStationProvider = 'cpcb' | 'openaq'

export interface StationMeasurementSummary {
  pollutant: string
  value: number | null
  unit: string
  measuredAt: string
  fetchedAt: string
}

export interface OfficialStation {
  id: string
  provider: OfficialStationProvider
  providerLabel: string
  externalStationId: string
  stationCode: string | null
  name: string
  city: string
  state: string
  latitude: number
  longitude: number
  status: 'active' | 'inactive' | 'maintenance' | 'unknown'
  lastVerifiedAt: string | null
  latestMeasuredAt: string | null
  freshness: FreshnessStatus
  measurements: StationMeasurementSummary[]
}

export interface OfficialStationsResult {
  stations: OfficialStation[]
  isConfigured: boolean
  error: string | null
}

export interface SyncTriggerResult {
  ok: boolean
  status: 'ok' | 'cooldown' | 'not_configured' | 'error'
  message: string
  stationsUpserted?: number
  measurementsUpserted?: number
}

export interface SyncTriggerOptions {
  state?: string
  latitude?: number
  longitude?: number
  radiusKm?: number
}

function getProviderLabel(provider: string): string {
  if (provider === 'cpcb') return 'CPCB / data.gov.in'
  if (provider === 'openaq') return 'OpenAQ API v3'
  return provider
}

/**
 * Loads ONLY verified physical monitoring stations (`coordinates_kind = 'station'`)
 * and their latest `station-observed` measurements from Supabase.
 * Optionally filters by Indian State / Union Territory.
 * Never mixes modeled Open-Meteo reference points into official stations.
 */
export async function fetchOfficialStations(options?: {
  state?: string
}): Promise<OfficialStationsResult> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      stations: [],
      isConfigured: false,
      error: null,
    }
  }

  let stationQuery = supabase
    .from('monitoring_stations')
    .select('*')
    .eq('coordinates_kind', 'station')
    .order('state', { ascending: true })
    .order('city', { ascending: true })
    .order('name', { ascending: true })

  const stateFilter = options?.state?.trim()
  if (stateFilter && stateFilter !== 'all') {
    stationQuery = stationQuery.eq('state', stateFilter)
  }

  const { data: stationRows, error: stationErr } = await stationQuery

  if (stationErr) {
    return {
      stations: [],
      isConfigured: true,
      error: 'Unable to load official monitoring stations from Supabase.',
    }
  }

  if (!stationRows || stationRows.length === 0) {
    return {
      stations: [],
      isConfigured: true,
      error: null,
    }
  }

  const stationIds = stationRows.map((row) => row.id)
  const latestByStation = new Map<string, Map<string, StationMeasurementSummary>>()

  // Batch station ID queries so India-wide station lists do not hit 500-row truncation
  const batchSize = 50
  for (let i = 0; i < stationIds.length; i += batchSize) {
    const batchIds = stationIds.slice(i, i + batchSize)
    const { data: measurementRows } = await supabase
      .from('environmental_measurements')
      .select('station_id, pollutant, value, unit, measured_at, fetched_at')
      .eq('data_classification', 'station-observed')
      .in('station_id', batchIds)
      .order('measured_at', { ascending: false })
      .limit(batchIds.length * 10)

    for (const row of measurementRows ?? []) {
      let pollutantMap = latestByStation.get(row.station_id)
      if (!pollutantMap) {
        pollutantMap = new Map()
        latestByStation.set(row.station_id, pollutantMap)
      }
      if (!pollutantMap.has(row.pollutant)) {
        pollutantMap.set(row.pollutant, {
          pollutant: row.pollutant,
          value: row.value,
          unit: row.unit,
          measuredAt: row.measured_at,
          fetchedAt: row.fetched_at,
        })
      }
    }
  }

  const stations: OfficialStation[] = stationRows.map((row) => {
    const measurements = Array.from(latestByStation.get(row.id)?.values() ?? [])
    const latestMeasuredAt =
      measurements
        .map((m) => m.measuredAt)
        .sort()
        .at(-1) ?? null

    return {
      id: row.id,
      provider: row.provider === 'openaq' ? 'openaq' : 'cpcb',
      providerLabel: getProviderLabel(row.provider),
      externalStationId: row.external_station_id,
      stationCode: row.station_code,
      name: row.name,
      city: row.city,
      state: row.state,
      latitude: row.latitude,
      longitude: row.longitude,
      status: row.status,
      lastVerifiedAt: row.last_verified_at,
      latestMeasuredAt,
      freshness: computeFreshness(latestMeasuredAt),
      measurements,
    }
  })

  return {
    stations,
    isConfigured: true,
    error: null,
  }
}

/**
 * Triggers the secure server-side Supabase Edge Function proxy.
 * Private API keys (`DATA_GOV_IN_API_KEY`, `OPENAQ_API_KEY`) stay strictly
 * inside Supabase Edge Function secrets.
 */
export async function triggerStationSync(
  provider: OfficialStationProvider,
  options?: SyncTriggerOptions,
): Promise<SyncTriggerResult> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      status: 'not_configured',
      message: 'Supabase is not configured in this environment.',
    }
  }

  const functionName =
    provider === 'cpcb' ? 'sync-cpcb-stations' : 'sync-openaq-stations'

  const payloadBody: Record<string, unknown> = {}
  if (options?.state && options.state !== 'all') {
    payloadBody.state = options.state
  }
  if (
    provider === 'openaq' &&
    typeof options?.latitude === 'number' &&
    typeof options?.longitude === 'number'
  ) {
    payloadBody.latitude = options.latitude
    payloadBody.longitude = options.longitude
    if (typeof options.radiusKm === 'number') {
      payloadBody.radiusKm = options.radiusKm
    }
  }

  try {
    const { data, error } = await supabase.functions.invoke(functionName, {
      method: 'POST',
      body: payloadBody,
    })

    if (error) {
      return {
        ok: false,
        status: 'error',
        message:
          error.message ||
          `Unable to invoke ${functionName}. Ensure the Edge Function is deployed and secrets are configured.`,
      }
    }

    const body = (data ?? {}) as {
      status?: string
      message?: string
      stationsUpserted?: number
      measurementsUpserted?: number
    }

    if (body.status === 'not_configured') {
      return {
        ok: false,
        status: 'not_configured',
        message: body.message ?? 'Provider API key is not configured on the server.',
      }
    }

    if (body.status === 'cooldown') {
      return {
        ok: true,
        status: 'cooldown',
        message: body.message ?? 'Stations were synced recently.',
      }
    }

    return {
      ok: true,
      status: 'ok',
      message: `Synced ${body.stationsUpserted ?? 0} station(s) and ${body.measurementsUpserted ?? 0} reading(s).`,
      stationsUpserted: body.stationsUpserted,
      measurementsUpserted: body.measurementsUpserted,
    }
  } catch (err) {
    return {
      ok: false,
      status: 'error',
      message:
        err instanceof Error
          ? err.message
          : 'Failed to reach the Edge Function proxy.',
    }
  }
}
