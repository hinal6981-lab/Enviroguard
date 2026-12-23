import {
  clearCachedPrefix,
  getCachedValue,
  setCachedValue,
} from '@/services/airQuality/cache'
import { CACHE_TTL_MS } from '@/services/airQuality/config'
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
  MultiRegionHistorySeries,
  TrendMetricKey,
} from '@/types/airQuality'

const CACHE_PREFIX = 'enviroguard:aq:v1:'
const SNAPSHOT_CACHE_KEY = `${CACHE_PREFIX}snapshot:open-meteo`

export async function getAirQualitySnapshot(options?: {
  forceRefresh?: boolean
  signal?: AbortSignal
}): Promise<AirQualitySnapshot> {
  const { forceRefresh = false, signal } = options ?? {}

  if (!forceRefresh) {
    const cached = getCachedValue<AirQualitySnapshot>(SNAPSHOT_CACHE_KEY)
    if (cached) {
      return { ...cached, fromCache: true }
    }
  }

  const fresh = await fetchOpenMeteoSnapshot(signal)
  setCachedValue(SNAPSHOT_CACHE_KEY, fresh, CACHE_TTL_MS)
  return fresh
}

export async function getAirQualityHistory(options: {
  locationId: string
  metric: TrendMetricKey
  range: HistoryRange
  forceRefresh?: boolean
  signal?: AbortSignal
}): Promise<HistoricalSeries> {
  const { locationId, metric, range, forceRefresh = false, signal } = options
  const cacheKey = `${CACHE_PREFIX}history:${locationId}:${metric}:${range}`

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
    signal,
  })
  setCachedValue(cacheKey, fresh, CACHE_TTL_MS)
  return fresh
}

export async function getMultiRegionHistory(options: {
  metric: TrendMetricKey
  range: HistoryRange
  forceRefresh?: boolean
  signal?: AbortSignal
}): Promise<MultiRegionHistorySeries> {
  const { metric, range, forceRefresh = false, signal } = options
  const cacheKey = `${CACHE_PREFIX}multi-history:${metric}:${range}`

  if (!forceRefresh) {
    const cached = getCachedValue<MultiRegionHistorySeries>(cacheKey)
    if (cached) {
      return { ...cached, fromCache: true }
    }
  }

  const fresh = await fetchOpenMeteoMultiRegionHistory({
    metric,
    range,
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
