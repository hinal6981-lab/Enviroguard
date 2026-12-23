import {
  classifyUsAqi,
  computeFreshness,
  formatChartLabel,
} from '@/services/airQuality/aqiScale'
import {
  DEFAULT_TIMEZONE,
  HISTORY_RANGE_OPTIONS,
  MONITORED_REGIONS,
  OPEN_METEO_AIR_QUALITY_URL,
  OPEN_METEO_WEATHER_URL,
  TREND_METRIC_OPTIONS,
} from '@/services/airQuality/config'
import type {
  AirQualitySnapshot,
  HistoricalPoint,
  HistoricalSeries,
  HistoryRange,
  LocationReading,
  MonitoredRegionConfig,
  MultiRegionHistoryPoint,
  MultiRegionHistorySeries,
  TrendMetricKey,
} from '@/types/airQuality'

const PROVIDER_NAME = 'Open-Meteo / CAMS Model'
const PROVIDER_URL = 'https://open-meteo.com/en/docs/air-quality-api'

interface OpenMeteoCurrentAirQuality {
  time?: string
  us_aqi?: number | null
  pm2_5?: number | null
  pm10?: number | null
  nitrogen_dioxide?: number | null
  sulphur_dioxide?: number | null
  carbon_monoxide?: number | null
  ozone?: number | null
}

interface OpenMeteoAirQualityResponse {
  latitude?: number
  longitude?: number
  current?: OpenMeteoCurrentAirQuality
  current_units?: Partial<Record<keyof OpenMeteoCurrentAirQuality, string>>
  hourly?: {
    time?: string[]
  } & Partial<Record<TrendMetricKey, Array<number | null>>>
  hourly_units?: Partial<Record<TrendMetricKey, string>>
}

interface OpenMeteoWeatherResponse {
  current?: {
    time?: string
    relative_humidity_2m?: number | null
  }
  current_units?: {
    relative_humidity_2m?: string
  }
}

function normalizeBatch<T>(payload: T | T[]): T[] {
  return Array.isArray(payload) ? payload : [payload]
}

function averageOrNull(values: Array<number | null>): number | null {
  const valid = values.filter((v): v is number => typeof v === 'number' && !Number.isNaN(v))
  if (valid.length === 0) return null
  const sum = valid.reduce((acc, value) => acc + value, 0)
  return Number((sum / valid.length).toFixed(1))
}

function toFiniteOrNull(value: number | null | undefined): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal })
  if (response.status === 429) {
    throw new Error('Open-Meteo rate limit reached. Please try again shortly.')
  }
  if (!response.ok) {
    throw new Error(`Open-Meteo request failed (HTTP ${response.status}).`)
  }
  return (await response.json()) as T
}

export async function fetchOpenMeteoSnapshot(
  signal?: AbortSignal,
  regions: MonitoredRegionConfig[] = MONITORED_REGIONS,
): Promise<AirQualitySnapshot> {
  const activeRegions = regions.length > 0 ? regions : MONITORED_REGIONS
  const latitudes = activeRegions.map((r) => r.latitude).join(',')
  const longitudes = activeRegions.map((r) => r.longitude).join(',')

  const aqParams = new URLSearchParams({
    latitude: latitudes,
    longitude: longitudes,
    current:
      'us_aqi,pm2_5,pm10,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide,ozone',
    timezone: DEFAULT_TIMEZONE,
  })

  const weatherParams = new URLSearchParams({
    latitude: latitudes,
    longitude: longitudes,
    current: 'relative_humidity_2m',
    timezone: DEFAULT_TIMEZONE,
  })

  const [aqPayload, weatherPayload] = await Promise.all([
    fetchJson<OpenMeteoAirQualityResponse | OpenMeteoAirQualityResponse[]>(
      `${OPEN_METEO_AIR_QUALITY_URL}?${aqParams.toString()}`,
      signal,
    ),
    fetchJson<OpenMeteoWeatherResponse | OpenMeteoWeatherResponse[]>(
      `${OPEN_METEO_WEATHER_URL}?${weatherParams.toString()}`,
      signal,
    ).catch(() => null),
  ])

  const aqList = normalizeBatch(aqPayload)
  const weatherList = weatherPayload ? normalizeBatch(weatherPayload) : []

  const locations: LocationReading[] = activeRegions.map((region, index) => {
    const aq = aqList[index]
    const weather = weatherList[index]
    const current = aq?.current
    const units = aq?.current_units
    const timestamp = current?.time ?? null
    const aqiValue = toFiniteOrNull(current?.us_aqi)
    const classification = classifyUsAqi(aqiValue)

    return {
      id: region.id,
      shortName: region.shortName,
      name: region.name,
      zoneType: region.zoneType,
      latitude: region.latitude,
      longitude: region.longitude,
      coordinatesKind: region.coordinatesKind,
      providerId: 'open-meteo',
      providerName: PROVIDER_NAME,
      dataOrigin: 'modeled',
      aqi: aqiValue !== null ? Math.round(aqiValue) : null,
      aqiStandard: aqiValue !== null ? 'US_EPA' : null,
      aqiCategory: classification.category,
      aqiTone: classification.tone,
      humidity: toFiniteOrNull(weather?.current?.relative_humidity_2m),
      humidityUnit: weather?.current_units?.relative_humidity_2m ?? '%',
      humidityTimestamp: weather?.current?.time ?? null,
      pollutants: {
        pm25: {
          value: toFiniteOrNull(current?.pm2_5),
          unit: units?.pm2_5 ?? 'μg/m³',
          timestamp,
        },
        pm10: {
          value: toFiniteOrNull(current?.pm10),
          unit: units?.pm10 ?? 'μg/m³',
          timestamp,
        },
        no2: {
          value: toFiniteOrNull(current?.nitrogen_dioxide),
          unit: units?.nitrogen_dioxide ?? 'μg/m³',
          timestamp,
        },
        so2: {
          value: toFiniteOrNull(current?.sulphur_dioxide),
          unit: units?.sulphur_dioxide ?? 'μg/m³',
          timestamp,
        },
        co: {
          value: toFiniteOrNull(current?.carbon_monoxide),
          unit: units?.carbon_monoxide ?? 'μg/m³',
          timestamp,
        },
        o3: {
          value: toFiniteOrNull(current?.ozone),
          unit: units?.ozone ?? 'μg/m³',
          timestamp,
        },
      },
      timestamp,
      freshness: computeFreshness(timestamp),
      note: region.note,
    }
  })

  const latestTimestamp =
    locations
      .map((l) => l.timestamp)
      .filter((t): t is string => Boolean(t))
      .sort()
      .at(-1) ?? null

  const avgAqi = averageOrNull(locations.map((l) => l.aqi))
  const avgPm25 = averageOrNull(locations.map((l) => l.pollutants.pm25.value))
  const avgHumidity = averageOrNull(locations.map((l) => l.humidity))

  return {
    providerId: 'open-meteo',
    providerName: PROVIDER_NAME,
    providerUrl: PROVIDER_URL,
    dataOrigin: 'modeled',
    isPhysicalStationData: false,
    stationCount: null,
    fetchedAt: new Date().toISOString(),
    latestMeasurementAt: latestTimestamp,
    freshness: computeFreshness(latestTimestamp),
    averageAqi: avgAqi !== null ? Math.round(avgAqi) : null,
    aqiStandard: avgAqi !== null ? 'US_EPA' : null,
    averagePm25: avgPm25,
    pm25Unit: locations[0]?.pollutants.pm25.unit ?? 'μg/m³',
    averageHumidity: avgHumidity !== null ? Math.round(avgHumidity) : null,
    humidityUnit: locations[0]?.humidityUnit ?? '%',
    locations,
    fromCache: false,
    limitationsNote:
      'Readings come from the Open-Meteo / CAMS atmospheric model at regional reference coordinates. Official physical CPCB/GPCB station feeds require private API keys and will be connected via a server-side proxy in Phase 6.',
  }
}

export async function fetchOpenMeteoHistory(options: {
  locationId: string
  metric: TrendMetricKey
  range: HistoryRange
  regions?: MonitoredRegionConfig[]
  signal?: AbortSignal
}): Promise<HistoricalSeries> {
  const {
    locationId,
    metric,
    range,
    regions = MONITORED_REGIONS,
    signal,
  } = options
  const activeRegions = regions.length > 0 ? regions : MONITORED_REGIONS
  const rangeMeta =
    HISTORY_RANGE_OPTIONS.find((item) => item.value === range) ??
    HISTORY_RANGE_OPTIONS[1]
  const metricMeta =
    TREND_METRIC_OPTIONS.find((item) => item.value === metric) ??
    TREND_METRIC_OPTIONS[0]

  const isAllRegions = locationId === 'all'
  const targetRegions = isAllRegions
    ? activeRegions
    : activeRegions.filter((r) => r.id === locationId)

  if (targetRegions.length === 0) {
    throw new Error('Selected monitoring region was not found.')
  }

  const params = new URLSearchParams({
    latitude: targetRegions.map((r) => r.latitude).join(','),
    longitude: targetRegions.map((r) => r.longitude).join(','),
    hourly: metric,
    past_days: String(rangeMeta.pastDays),
    forecast_days: '0',
    timezone: DEFAULT_TIMEZONE,
  })

  const payload = await fetchJson<
    OpenMeteoAirQualityResponse | OpenMeteoAirQualityResponse[]
  >(`${OPEN_METEO_AIR_QUALITY_URL}?${params.toString()}`, signal)

  const list = normalizeBatch(payload)
  const times = list[0]?.hourly?.time ?? []
  const unit = list[0]?.hourly_units?.[metric] ?? metricMeta.defaultUnit

  const rawPoints: HistoricalPoint[] = times.map((time, index) => {
    const values = list.map((item) => toFiniteOrNull(item.hourly?.[metric]?.[index]))
    const aggregated = averageOrNull(values)
    return {
      timestamp: time,
      label: formatChartLabel(time, range),
      value: aggregated,
    }
  })

  // Keep points readable for 7d/30d while preserving null gaps explicitly
  const points =
    range === '24h'
      ? rawPoints.slice(-24)
      : range === '7d'
        ? rawPoints.filter((_, idx) => idx % 3 === 0)
        : rawPoints.filter((_, idx) => idx % 6 === 0)

  return {
    providerId: 'open-meteo',
    providerName: PROVIDER_NAME,
    dataOrigin: 'modeled',
    locationId,
    locationName: isAllRegions
      ? 'All Monitored Regions (Mean)'
      : targetRegions[0].name,
    metric,
    metricLabel: metricMeta.label,
    unit: unit === 'USAQI' ? 'US AQI' : unit,
    range,
    fetchedAt: new Date().toISOString(),
    fromCache: false,
    points,
  }
}

/**
 * Fetches current Open-Meteo / CAMS modeled air-quality & weather humidity
 * for any searched Indian city/town coordinate. Explicitly tagged as `modeled`
 * (`region-reference`), never as a physical monitoring station.
 */
export async function fetchOpenMeteoPointReading(options: {
  id: string
  name: string
  state: string
  latitude: number
  longitude: number
  signal?: AbortSignal
}): Promise<LocationReading> {
  const { id, name, state, latitude, longitude, signal } = options

  const aqParams = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current:
      'us_aqi,pm2_5,pm10,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide,ozone',
    timezone: DEFAULT_TIMEZONE,
  })

  const weatherParams = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'relative_humidity_2m',
    timezone: DEFAULT_TIMEZONE,
  })

  const [aqPayload, weatherPayload] = await Promise.all([
    fetchJson<OpenMeteoAirQualityResponse>(
      `${OPEN_METEO_AIR_QUALITY_URL}?${aqParams.toString()}`,
      signal,
    ),
    fetchJson<OpenMeteoWeatherResponse>(
      `${OPEN_METEO_WEATHER_URL}?${weatherParams.toString()}`,
      signal,
    ).catch(() => null),
  ])

  const current = aqPayload.current
  const units = aqPayload.current_units
  const timestamp = current?.time ?? null
  const aqiValue = toFiniteOrNull(current?.us_aqi)
  const classification = classifyUsAqi(aqiValue)

  return {
    id,
    shortName: name,
    name: `${name}, ${state}`,
    zoneType: `${state} · Searched Location (Model)`,
    latitude,
    longitude,
    coordinatesKind: 'region-reference',
    providerId: 'open-meteo',
    providerName: PROVIDER_NAME,
    dataOrigin: 'modeled',
    aqi: aqiValue !== null ? Math.round(aqiValue) : null,
    aqiStandard: aqiValue !== null ? 'US_EPA' : null,
    aqiCategory: classification.category,
    aqiTone: classification.tone,
    humidity: toFiniteOrNull(weatherPayload?.current?.relative_humidity_2m),
    humidityUnit: weatherPayload?.current_units?.relative_humidity_2m ?? '%',
    humidityTimestamp: weatherPayload?.current?.time ?? null,
    pollutants: {
      pm25: {
        value: toFiniteOrNull(current?.pm2_5),
        unit: units?.pm2_5 ?? 'μg/m³',
        timestamp,
      },
      pm10: {
        value: toFiniteOrNull(current?.pm10),
        unit: units?.pm10 ?? 'μg/m³',
        timestamp,
      },
      no2: {
        value: toFiniteOrNull(current?.nitrogen_dioxide),
        unit: units?.nitrogen_dioxide ?? 'μg/m³',
        timestamp,
      },
      so2: {
        value: toFiniteOrNull(current?.sulphur_dioxide),
        unit: units?.sulphur_dioxide ?? 'μg/m³',
        timestamp,
      },
      co: {
        value: toFiniteOrNull(current?.carbon_monoxide),
        unit: units?.carbon_monoxide ?? 'μg/m³',
        timestamp,
      },
      o3: {
        value: toFiniteOrNull(current?.ozone),
        unit: units?.ozone ?? 'μg/m³',
        timestamp,
      },
    },
    timestamp,
    freshness: computeFreshness(timestamp),
    note: 'Modeled atmospheric estimate for searched Indian coordinates (not a physical monitoring station).',
  }
}

/**
 * Fetches aligned hourly historical readings for ALL four Gujarat reference
 * points in a single batched Open-Meteo API request. Preserves null values
 * verbatim so missing readings are never disguised as zeros.
 */
export async function fetchOpenMeteoMultiRegionHistory(options: {
  metric: TrendMetricKey
  range: HistoryRange
  regions?: MonitoredRegionConfig[]
  signal?: AbortSignal
}): Promise<MultiRegionHistorySeries> {
  const {
    metric,
    range,
    regions = MONITORED_REGIONS,
    signal,
  } = options
  const activeRegions = regions.length > 0 ? regions : MONITORED_REGIONS
  const rangeMeta =
    HISTORY_RANGE_OPTIONS.find((item) => item.value === range) ??
    HISTORY_RANGE_OPTIONS[1]
  const metricMeta =
    TREND_METRIC_OPTIONS.find((item) => item.value === metric) ??
    TREND_METRIC_OPTIONS[0]

  const params = new URLSearchParams({
    latitude: activeRegions.map((r) => r.latitude).join(','),
    longitude: activeRegions.map((r) => r.longitude).join(','),
    hourly: metric,
    past_days: String(rangeMeta.pastDays),
    forecast_days: '0',
    timezone: DEFAULT_TIMEZONE,
  })

  const payload = await fetchJson<
    OpenMeteoAirQualityResponse | OpenMeteoAirQualityResponse[]
  >(`${OPEN_METEO_AIR_QUALITY_URL}?${params.toString()}`, signal)

  const list = normalizeBatch(payload)
  const times = list[0]?.hourly?.time ?? []
  const unit = list[0]?.hourly_units?.[metric] ?? metricMeta.defaultUnit

  const points: MultiRegionHistoryPoint[] = times.map((time, index) => {
    const values: Record<string, number | null> = {}
    activeRegions.forEach((region, regionIdx) => {
      values[region.id] = toFiniteOrNull(list[regionIdx]?.hourly?.[metric]?.[index])
    })

    return {
      timestamp: time,
      label: formatChartLabel(time, range),
      values,
    }
  })

  const trimmedPoints = range === '24h' ? points.slice(-24) : points

  return {
    providerId: 'open-meteo',
    providerName: PROVIDER_NAME,
    dataOrigin: 'modeled',
    metric,
    metricLabel: metricMeta.label,
    unit: unit === 'USAQI' ? 'US AQI' : unit,
    range,
    fetchedAt: new Date().toISOString(),
    fromCache: false,
    regionIds: activeRegions.map((r) => r.id),
    points: trimmedPoints,
  }
}
