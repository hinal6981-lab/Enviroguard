import { getCachedValue, setCachedValue } from '@/services/airQuality/cache'

const GEOCODING_API_URL = 'https://geocoding-api.open-meteo.com/v1/search'
const GEOCODE_CACHE_TTL_MS = 60 * 60 * 1000 // 1 hour

export interface IndiaPlaceResult {
  id: string
  name: string
  state: string
  district: string | null
  latitude: number
  longitude: number
  label: string
}

interface OpenMeteoGeoItem {
  id: number
  name: string
  latitude: number
  longitude: number
  country_code?: string
  admin1?: string
  admin2?: string
}

/**
 * Searches cities, towns, and districts across all Indian states and Union
 * Territories using the keyless Open-Meteo Geocoding API (`countryCode=IN`).
 */
export async function searchIndiaLocations(
  query: string,
  signal?: AbortSignal,
): Promise<IndiaPlaceResult[]> {
  const trimmed = query.trim()
  if (trimmed.length < 2) return []

  const cacheKey = `enviroguard:geo:in:${trimmed.toLowerCase()}`
  const cached = getCachedValue<IndiaPlaceResult[]>(cacheKey)
  if (cached) return cached

  const params = new URLSearchParams({
    name: trimmed,
    count: '10',
    language: 'en',
    format: 'json',
    countryCode: 'IN',
  })

  const response = await fetch(`${GEOCODING_API_URL}?${params.toString()}`, {
    signal,
  })

  if (!response.ok) {
    throw new Error(`Location search failed (HTTP ${response.status}).`)
  }

  const payload = (await response.json()) as { results?: OpenMeteoGeoItem[] }
  const results = Array.isArray(payload.results) ? payload.results : []

  const normalized: IndiaPlaceResult[] = results
    .filter((item) => item.country_code === 'IN' || !item.country_code)
    .map((item) => {
      const state = item.admin1?.trim() || 'India'
      const district = item.admin2?.trim() || null
      const label = district && district !== item.name
        ? `${item.name}, ${district}, ${state}`
        : `${item.name}, ${state}`

      return {
        id: `in-geo-${item.id}`,
        name: item.name,
        state,
        district,
        latitude: item.latitude,
        longitude: item.longitude,
        label,
      }
    })

  setCachedValue(cacheKey, normalized, GEOCODE_CACHE_TTL_MS)
  return normalized
}
