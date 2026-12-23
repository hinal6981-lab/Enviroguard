import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { getCorsHeaders, jsonResponse } from '../_shared/cors.ts'
import {
  isValidIndiaCoordinate,
  normalizeIndianStateInput,
} from '../_shared/indiaStates.ts'

const OPENAQ_API_BASE = 'https://api.openaq.org/v3'
const INDIA_COUNTRY_ID = 9
const SYNC_COOLDOWN_MINUTES = 15
const MAX_STATIONS_PER_SYNC = 25 // Stay safely under OpenAQ v3 free limit (60 req/min)

type SupportedPollutant = 'pm2_5' | 'pm10' | 'no2' | 'so2' | 'co' | 'o3' | 'humidity'

interface OpenAqSensor {
  id: number
  parameter?: {
    name?: string
    units?: string
  }
}

interface OpenAqLocation {
  id: number
  name?: string
  locality?: string | null
  coordinates?: {
    latitude?: number
    longitude?: number
  }
  sensors?: OpenAqSensor[]
  datetimeLast?: {
    utc?: string
  } | null
}

interface OpenAqLatestItem {
  sensorsId: number
  value?: number | null
  datetime?: {
    utc?: string
  }
}

const OPENAQ_PARAM_MAP: Record<string, SupportedPollutant> = {
  pm25: 'pm2_5',
  pm10: 'pm10',
  no2: 'no2',
  so2: 'so2',
  co: 'co',
  o3: 'o3',
  relativehumidity: 'humidity',
  rh: 'humidity',
}

Deno.serve(async (req: Request) => {
  const corsHeaders = getCorsHeaders(req.headers.get('origin'))

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed. Use POST.' }, 405, corsHeaders)
  }

  const apiKey = Deno.env.get('OPENAQ_API_KEY')?.trim()
  const supabaseUrl = Deno.env.get('SUPABASE_URL')?.trim()
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')?.trim()

  if (!apiKey) {
    return jsonResponse(
      {
        status: 'not_configured',
        provider: 'openaq',
        message:
          'OPENAQ_API_KEY is not configured in Supabase Edge Function secrets.',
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

  let targetCoords: { latitude: number; longitude: number; radiusMeters: number } | null = null
  let stateHint: string | null = null

  try {
    const text = await req.text()
    if (text.trim()) {
      const body = JSON.parse(text) as {
        latitude?: unknown
        longitude?: unknown
        radiusKm?: unknown
        state?: unknown
      }

      if (body.state !== undefined && body.state !== null && body.state !== '') {
        stateHint = normalizeIndianStateInput(body.state)
      }

      if (body.latitude !== undefined && body.longitude !== undefined) {
        const lat = Number(body.latitude)
        const lon = Number(body.longitude)
        if (!isValidIndiaCoordinate(lat, lon)) {
          return jsonResponse(
            { error: 'Coordinates must fall within India bounds.' },
            400,
            corsHeaders,
          )
        }
        const radiusKm = Math.min(Math.max(Number(body.radiusKm) || 25, 5), 25)
        targetCoords = {
          latitude: lat,
          longitude: lon,
          radiusMeters: Math.round(radiusKm * 1000),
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
    // Enforce cooldown for global India sync (targeted coordinate syncs still respect 15m per-station freshness)
    if (!targetCoords) {
      const { data: latestStation } = await adminClient
        .from('monitoring_stations')
        .select('last_verified_at')
        .eq('provider', 'openaq')
        .order('last_verified_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (latestStation?.last_verified_at) {
        const ageMinutes =
          (Date.now() - new Date(latestStation.last_verified_at).getTime()) /
          (1000 * 60)
        if (ageMinutes < SYNC_COOLDOWN_MINUTES) {
          return jsonResponse(
            {
              status: 'cooldown',
              provider: 'openaq',
              nextSyncInMinutes: Math.ceil(SYNC_COOLDOWN_MINUTES - ageMinutes),
              message: 'OpenAQ stations were synced recently. Serving persisted database records.',
            },
            200,
            corsHeaders,
          )
        }
      }
    }

    const headers = { 'X-API-Key': apiKey }
    const locationsUrl = targetCoords
      ? `${OPENAQ_API_BASE}/locations?coordinates=${targetCoords.latitude},${targetCoords.longitude}&radius=${targetCoords.radiusMeters}&limit=${MAX_STATIONS_PER_SYNC}&page=1`
      : `${OPENAQ_API_BASE}/locations?countries_id=${INDIA_COUNTRY_ID}&limit=${MAX_STATIONS_PER_SYNC}&page=1`

    const locRes = await fetch(locationsUrl, { headers })
    if (locRes.status === 429) {
      return jsonResponse(
        { error: 'OpenAQ API v3 rate limit reached. Please retry later.' },
        429,
        corsHeaders,
      )
    }
    if (!locRes.ok) {
      console.error(`OpenAQ locations HTTP ${locRes.status}`)
      return jsonResponse(
        { error: `Upstream OpenAQ request failed (HTTP ${locRes.status}).` },
        502,
        corsHeaders,
      )
    }

    const locPayload = (await locRes.json()) as { results?: OpenAqLocation[] }
    const locations = Array.isArray(locPayload.results) ? locPayload.results : []
    const nowIso = new Date().toISOString()

    let stationsUpserted = 0
    let measurementsUpserted = 0

    for (const loc of locations) {
      const lat = loc.coordinates?.latitude
      const lon = loc.coordinates?.longitude
      if (
        typeof lat !== 'number' ||
        typeof lon !== 'number' ||
        !isValidIndiaCoordinate(lat, lon) ||
        !loc.name
      ) {
        continue
      }

      const city = (loc.locality || loc.name).trim()

      const { data: stationRow, error: stationErr } = await adminClient
        .from('monitoring_stations')
        .upsert(
          {
            provider: 'openaq',
            external_station_id: String(loc.id),
            station_code: `OPENAQ-${loc.id}`,
            name: loc.name.trim(),
            city,
            state: stateHint ?? 'Unknown',
            latitude: lat,
            longitude: lon,
            coordinates_kind: 'station',
            status: 'active',
            last_verified_at: nowIso,
            source_metadata: {
              api_version: 'v3',
              datetime_last_utc: loc.datetimeLast?.utc ?? null,
            },
          },
          { onConflict: 'provider,external_station_id' },
        )
        .select('id')
        .single()

      if (stationErr || !stationRow) {
        console.error('OpenAQ station upsert failed:', stationErr?.message)
        continue
      }
      stationsUpserted += 1

      const sensorMeta = new Map<number, { pollutant: SupportedPollutant; unit: string }>()
      for (const sensor of loc.sensors ?? []) {
        const paramName = (sensor.parameter?.name ?? '').toLowerCase()
        const mapped = OPENAQ_PARAM_MAP[paramName]
        if (!mapped) continue
        sensorMeta.set(sensor.id, {
          pollutant: mapped,
          unit: sensor.parameter?.units ?? (mapped === 'humidity' ? '%' : 'µg/m³'),
        })
      }

      if (sensorMeta.size === 0) continue

      const latestRes = await fetch(`${OPENAQ_API_BASE}/locations/${loc.id}/latest`, {
        headers,
      })

      if (latestRes.status === 429) {
        console.error('OpenAQ latest endpoint rate limited; stopping batch early.')
        break
      }
      if (!latestRes.ok) continue

      const latestPayload = (await latestRes.json()) as {
        results?: OpenAqLatestItem[]
      }

      for (const item of latestPayload.results ?? []) {
        const meta = sensorMeta.get(item.sensorsId)
        const measuredAt = item.datetime?.utc
        if (!meta || !measuredAt) continue

        const numericVal =
          typeof item.value === 'number' && Number.isFinite(item.value)
            ? item.value
            : null

        const { error: measErr } = await adminClient
          .from('environmental_measurements')
          .upsert(
            {
              station_id: stationRow.id as string,
              pollutant: meta.pollutant,
              value: numericVal,
              unit: meta.unit,
              measured_at: measuredAt,
              fetched_at: nowIso,
              provider: 'openaq',
              data_classification: 'station-observed',
              source_metadata: {
                openaq_sensor_id: item.sensorsId,
                api_version: 'v3',
              },
            },
            { onConflict: 'station_id,pollutant,measured_at,provider' },
          )

        if (!measErr) {
          measurementsUpserted += 1
        }
      }
    }

    return jsonResponse(
      {
        status: 'ok',
        provider: 'openaq',
        stationsUpserted,
        measurementsUpserted,
        fetchedAt: nowIso,
      },
      200,
      corsHeaders,
    )
  } catch (err) {
    console.error('sync-openaq-stations error:', err instanceof Error ? err.message : 'unknown')
    return jsonResponse(
      { error: 'Unexpected error while syncing OpenAQ station data.' },
      500,
      corsHeaders,
    )
  }
})
