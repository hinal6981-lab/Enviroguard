import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { getCorsHeaders, jsonResponse } from '../_shared/cors.ts'
import {
  isValidIndiaCoordinate,
  normalizeIndianStateInput,
} from '../_shared/indiaStates.ts'

const CPCB_RESOURCE_ID = '3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69'
const CPCB_API_BASE = `https://api.data.gov.in/resource/${CPCB_RESOURCE_ID}`
const SYNC_COOLDOWN_MINUTES = 15
const PAGE_SIZE = 1000
const MAX_ALL_INDIA_PAGES = 5

type SupportedPollutant =
  | 'cpcb_aqi'
  | 'pm2_5'
  | 'pm10'
  | 'no2'
  | 'so2'
  | 'co'
  | 'o3'

interface CpcbRecord {
  country?: string
  state?: string
  city?: string
  station?: string
  last_update?: string
  latitude?: string | number
  longitude?: string | number
  pollutant_id?: string
  avg_value?: string | number | null
  min_value?: string | number | null
  max_value?: string | number | null
  pollutant_avg?: string | number | null
  pollutant_min?: string | number | null
  pollutant_max?: string | number | null
  pollutant_unit?: string
}

const POLLUTANT_MAP: Record<string, SupportedPollutant> = {
  'PM2.5': 'pm2_5',
  PM25: 'pm2_5',
  PM10: 'pm10',
  NO2: 'no2',
  SO2: 'so2',
  CO: 'co',
  OZONE: 'o3',
  O3: 'o3',
  AQI: 'cpcb_aqi',
}

function parseFiniteNumber(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === '' || raw === 'NA') {
    return null
  }
  const num = Number(raw)
  return Number.isFinite(num) ? num : null
}

function parseCpcbTimestamp(raw: string | undefined): string | null {
  if (!raw) return null
  const trimmed = raw.trim()

  const dmyMatch = trimmed.match(
    /^(\d{2})-(\d{2})-(\d{4})\s+(\d{2}):(\d{2}):(\d{2})$/,
  )
  if (dmyMatch) {
    const [, dd, mm, yyyy, hh, min, ss] = dmyMatch
    const isoIst = `${yyyy}-${mm}-${dd}T${hh}:${min}:${ss}+05:30`
    const parsed = new Date(isoIst)
    return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString()
  }

  const parsed = new Date(trimmed)
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString()
}

function slugifyStationId(state: string, city: string, station: string): string {
  return `${state}-${city}-${station}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

Deno.serve(async (req: Request) => {
  const corsHeaders = getCorsHeaders(req.headers.get('origin'))

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed. Use POST.' }, 405, corsHeaders)
  }

  const apiKey = Deno.env.get('DATA_GOV_IN_API_KEY')?.trim()
  const supabaseUrl = Deno.env.get('SUPABASE_URL')?.trim()
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')?.trim()

  if (!apiKey) {
    return jsonResponse(
      {
        status: 'not_configured',
        provider: 'cpcb',
        message:
          'DATA_GOV_IN_API_KEY is not configured in Supabase Edge Function secrets.',
      },
      503,
      corsHeaders,
    )
  }

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(
      { error: 'Supabase server environment is missing required credentials.' },
      500,
      corsHeaders,
    )
  }

  let requestedState: string | null = null
  try {
    const text = await req.text()
    if (text.trim()) {
      const body = JSON.parse(text) as { state?: unknown }
      if (body.state !== undefined && body.state !== null && body.state !== '') {
        requestedState = normalizeIndianStateInput(body.state)
        if (!requestedState) {
          return jsonResponse(
            { error: 'Invalid Indian state or Union Territory specified.' },
            400,
            corsHeaders,
          )
        }
      }
    }
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400, corsHeaders)
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  })

  try {
    // Enforce server-side cooldown (scoped to requestedState if provided)
    let cooldownQuery = adminClient
      .from('monitoring_stations')
      .select('last_verified_at')
      .eq('provider', 'cpcb')
      .order('last_verified_at', { ascending: false })
      .limit(1)

    if (requestedState) {
      cooldownQuery = cooldownQuery.eq('state', requestedState)
    }

    const { data: latestStation } = await cooldownQuery.maybeSingle()

    if (latestStation?.last_verified_at) {
      const ageMinutes =
        (Date.now() - new Date(latestStation.last_verified_at).getTime()) /
        (1000 * 60)
      if (ageMinutes < SYNC_COOLDOWN_MINUTES) {
        return jsonResponse(
          {
            status: 'cooldown',
            provider: 'cpcb',
            state: requestedState ?? 'All India',
            nextSyncInMinutes: Math.ceil(SYNC_COOLDOWN_MINUTES - ageMinutes),
            message: `CPCB stations (${requestedState ?? 'All India'}) were synced recently. Serving persisted database records.`,
          },
          200,
          corsHeaders,
        )
      }
    }

    const allRecords: CpcbRecord[] = []
    const maxPages = requestedState ? 2 : MAX_ALL_INDIA_PAGES

    for (let page = 0; page < maxPages; page += 1) {
      const url = new URL(CPCB_API_BASE)
      url.searchParams.set('api-key', apiKey)
      url.searchParams.set('format', 'json')
      url.searchParams.set('limit', String(PAGE_SIZE))
      url.searchParams.set('offset', String(page * PAGE_SIZE))
      if (requestedState) {
        url.searchParams.set('filters[state]', requestedState)
      }

      const upstream = await fetch(url.toString())
      if (upstream.status === 429) {
        return jsonResponse(
          { error: 'data.gov.in rate limit reached. Please retry later.' },
          429,
          corsHeaders,
        )
      }
      if (!upstream.ok) {
        console.error(`CPCB upstream HTTP ${upstream.status}`)
        return jsonResponse(
          { error: `Upstream CPCB request failed (HTTP ${upstream.status}).` },
          502,
          corsHeaders,
        )
      }

      const payload = (await upstream.json()) as { records?: CpcbRecord[] }
      const batch = Array.isArray(payload.records) ? payload.records : []
      allRecords.push(...batch)
      if (batch.length < PAGE_SIZE) break
    }

    const nowIso = new Date().toISOString()
    let stationsUpserted = 0
    let measurementsUpserted = 0
    let skippedNoCoords = 0

    // Group stations & measurements for efficient bulk upserts
    const stationRowsMap = new Map<
      string,
      {
        provider: 'cpcb'
        external_station_id: string
        name: string
        city: string
        state: string
        latitude: number
        longitude: number
        coordinates_kind: 'station'
        status: 'active'
        last_verified_at: string
        source_metadata: Record<string, unknown>
      }
    >()

    const pendingMeasurements: Array<{
      externalStationId: string
      pollutant: SupportedPollutant
      value: number | null
      unit: string
      measuredAt: string
      sourceMetadata: Record<string, unknown>
    }> = []

    for (const record of allRecords) {
      const state = record.state?.trim() ?? ''
      const city = record.city?.trim() ?? ''
      const stationName = record.station?.trim() ?? ''
      if (!state || !city || !stationName) continue

      if (requestedState && state.toLowerCase() !== requestedState.toLowerCase()) {
        continue
      }

      const lat = parseFiniteNumber(record.latitude)
      const lon = parseFiniteNumber(record.longitude)
      if (!isValidIndiaCoordinate(lat, lon)) {
        skippedNoCoords += 1
        continue
      }

      const externalId = slugifyStationId(state, city, stationName)
      if (!stationRowsMap.has(externalId)) {
        stationRowsMap.set(externalId, {
          provider: 'cpcb',
          external_station_id: externalId,
          name: stationName,
          city,
          state,
          latitude: lat!,
          longitude: lon!,
          coordinates_kind: 'station',
          status: 'active',
          last_verified_at: nowIso,
          source_metadata: {
            dataset: 'data.gov.in',
            resource_id: CPCB_RESOURCE_ID,
            raw_last_update: record.last_update ?? null,
          },
        })
      }

      const pollutantKey =
        POLLUTANT_MAP[(record.pollutant_id ?? '').trim().toUpperCase()]
      const measuredAt = parseCpcbTimestamp(record.last_update)
      const value = parseFiniteNumber(record.avg_value ?? record.pollutant_avg)

      if (!pollutantKey || !measuredAt) continue

      const rawUnit = record.pollutant_unit?.trim()
      const unit = rawUnit
        ? rawUnit
        : pollutantKey === 'cpcb_aqi'
          ? 'CPCB AQI'
          : 'Unspecified'

      pendingMeasurements.push({
        externalStationId: externalId,
        pollutant: pollutantKey,
        value,
        unit,
        measuredAt,
        sourceMetadata: {
          resource_id: CPCB_RESOURCE_ID,
          min: parseFiniteNumber(record.min_value ?? record.pollutant_min),
          max: parseFiniteNumber(record.max_value ?? record.pollutant_max),
        },
      })
    }

    const stationRows = Array.from(stationRowsMap.values())
    const stationIdByExt = new Map<string, string>()

    if (stationRows.length > 0) {
      const { data: upsertedStations, error: stationErr } = await adminClient
        .from('monitoring_stations')
        .upsert(stationRows, { onConflict: 'provider,external_station_id' })
        .select('id, external_station_id')

      if (stationErr) {
        console.error('CPCB bulk station upsert failed:', stationErr.message)
      } else {
        for (const row of upsertedStations ?? []) {
          stationIdByExt.set(row.external_station_id as string, row.id as string)
        }
        stationsUpserted = stationIdByExt.size
      }
    }

    const measurementRows = pendingMeasurements
      .map((item) => {
        const stationId = stationIdByExt.get(item.externalStationId)
        if (!stationId) return null
        return {
          station_id: stationId,
          pollutant: item.pollutant,
          value: item.value,
          unit: item.unit,
          measured_at: item.measuredAt,
          fetched_at: nowIso,
          provider: 'cpcb',
          data_classification: 'station-observed' as const,
          source_metadata: item.sourceMetadata,
        }
      })
      .filter((row): row is NonNullable<typeof row> => row !== null)

    if (measurementRows.length > 0) {
      const chunkSize = 500
      for (let i = 0; i < measurementRows.length; i += chunkSize) {
        const chunk = measurementRows.slice(i, i + chunkSize)
        const { error: measErr } = await adminClient
          .from('environmental_measurements')
          .upsert(chunk, {
            onConflict: 'station_id,pollutant,measured_at,provider',
          })

        if (!measErr) {
          measurementsUpserted += chunk.length
        }
      }
    }

    return jsonResponse(
      {
        status: 'ok',
        provider: 'cpcb',
        state: requestedState ?? 'All India',
        stationsUpserted,
        measurementsUpserted,
        skippedNoCoords,
        fetchedAt: nowIso,
      },
      200,
      corsHeaders,
    )
  } catch (err) {
    console.error('sync-cpcb-stations error:', err instanceof Error ? err.message : 'unknown')
    return jsonResponse(
      { error: 'Unexpected error while syncing CPCB station data.' },
      500,
      corsHeaders,
    )
  }
})
