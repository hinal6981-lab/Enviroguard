import {
  clearCachedPrefix,
  getCachedValue,
  setCachedValue,
} from '@/services/airQuality/cache'
import { CACHE_TTL_MS, MONITORED_REGIONS } from '@/services/airQuality/config'
import {
  fetchOpenMeteoHistory,
  fetchOpenMeteoMultiRegionHistory,
  fetchOpenMeteoPointReading,
  fetchOpenMeteoSnapshot,
} from '@/services/airQuality/providers/openMeteoProvider'
import type {
  AirQualitySnapshot,
  HistoricalSeries,
  HistoryRange,
  LocationReading,
  MonitoredRegionConfig,
  MultiRegionHistorySeries,
  TrendMetricKey,
} from '@/types/airQuality'

const CACHE_PREFIX = 'enviroguard:aq:v1:'

function getRegionsSignature(regions?: MonitoredRegionConfig[]): string {
  const list = regions && regions.length > 0 ? regions : MONITORED_REGIONS
  return list.map((r) => r.id).join(',')
}

export async function getAirQualitySnapshot(options?: {
  regions?: MonitoredRegionConfig[]
  forceRefresh?: boolean
  signal?: AbortSignal
}): Promise<AirQualitySnapshot> {
  const { regions, forceRefresh = false, signal } = options ?? {}
  const cacheKey = `${CACHE_PREFIX}snapshot:open-meteo:${getRegionsSignature(regions)}`

  if (!forceRefresh) {
    const cached = getCachedValue<AirQualitySnapshot>(cacheKey)
    if (cached) {
      return { ...cached, fromCache: true }
    }
  }

  const fresh = await fetchOpenMeteoSnapshot(signal, regions)
  setCachedValue(cacheKey, fresh, CACHE_TTL_MS)
  return fresh
}

export async function getAirQualityHistory(options: {
  locationId: string
  metric: TrendMetricKey
  range: HistoryRange
  regions?: MonitoredRegionConfig[]
  forceRefresh?: boolean
  signal?: AbortSignal
}): Promise<HistoricalSeries> {
  const {
    locationId,
    metric,
    range,
    regions,
    forceRefresh = false,
    signal,
  } = options
  const cacheKey = `${CACHE_PREFIX}history:${getRegionsSignature(regions)}:${locationId}:${metric}:${range}`

  if (!forceRefresh) {
    const cached = getCachedValue<HistoricalSeries>(cacheKey)
    if (cached) {
      return { ...cached, fromCache: true }
    }
  }

  const fresh = await fetchOpenMeteoHistory({
    locationId,
    metric,
    range,
    regions,
    signal,
  })
  setCachedValue(cacheKey, fresh, CACHE_TTL_MS)
  return fresh
}

export async function getMultiRegionHistory(options: {
  metric: TrendMetricKey
  range: HistoryRange
  regions?: MonitoredRegionConfig[]
  forceRefresh?: boolean
  signal?: AbortSignal
}): Promise<MultiRegionHistorySeries> {
  const { metric, range, regions, forceRefresh = false, signal } = options
  const cacheKey = `${CACHE_PREFIX}multi-history:${getRegionsSignature(regions)}:${metric}:${range}`

  if (!forceRefresh) {
    const cached = getCachedValue<MultiRegionHistorySeries>(cacheKey)
    if (cached) {
      return { ...cached, fromCache: true }
    }
  }

  const fresh = await fetchOpenMeteoMultiRegionHistory({
    metric,
    range,
    regions,
    signal,
  })
  setCachedValue(cacheKey, fresh, CACHE_TTL_MS)
  return fresh
}

export async function getLocationModelReading(options: {
  id: string
  name: string
  state: string
  latitude: number
  longitude: number
  forceRefresh?: boolean
  signal?: AbortSignal
}): Promise<LocationReading> {
  const { id, name, state, latitude, longitude, forceRefresh = false, signal } =
    options
  const cacheKey = `${CACHE_PREFIX}point:${latitude.toFixed(3)}:${longitude.toFixed(3)}`

  if (!forceRefresh) {
    const cached = getCachedValue<LocationReading>(cacheKey)
    if (cached) return cached
  }

  const fresh = await fetchOpenMeteoPointReading({
    id,
    name,
    state,
    latitude,
    longitude,
    signal,
  })
  setCachedValue(cacheKey, fresh, CACHE_TTL_MS)
  return fresh
}

export function clearAirQualityCache(): void {
  clearCachedPrefix(CACHE_PREFIX)
}
