import { useCallback, useEffect, useState } from 'react'
import { MONITORED_REGIONS } from '@/services/airQuality/config'
import type { IndiaPlaceResult } from '@/services/geocoding/openMeteoGeocoding'
import type { MonitoredRegionConfig } from '@/types/airQuality'

const STORAGE_KEY = 'enviroguard:tracked-locations:v1'

function loadTrackedLocations(): MonitoredRegionConfig[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return MONITORED_REGIONS
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return MONITORED_REGIONS
    }
    const valid = parsed.filter(
      (item): item is MonitoredRegionConfig =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as MonitoredRegionConfig).id === 'string' &&
        typeof (item as MonitoredRegionConfig).shortName === 'string' &&
        typeof (item as MonitoredRegionConfig).name === 'string' &&
        typeof (item as MonitoredRegionConfig).latitude === 'number' &&
        typeof (item as MonitoredRegionConfig).longitude === 'number',
    )
    return valid.length > 0 ? valid : MONITORED_REGIONS
  } catch {
    return MONITORED_REGIONS
  }
}

function saveTrackedLocations(locations: MonitoredRegionConfig[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(locations))
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function useTrackedLocations() {
  const [locations, setLocations] = useState<MonitoredRegionConfig[]>(() =>
    loadTrackedLocations(),
  )

  useEffect(() => {
    saveTrackedLocations(locations)
  }, [locations])

  const addLocation = useCallback((place: IndiaPlaceResult) => {
    setLocations((prev) => {
      if (prev.some((item) => item.id === place.id)) {
        return prev
      }
      const nextItem: MonitoredRegionConfig = {
        id: place.id,
        shortName: place.name,
        name: `${place.name}, ${place.state}`,
        zoneType: `${place.state} · Model Location`,
        latitude: place.latitude,
        longitude: place.longitude,
        coordinatesKind: 'region-reference',
        note: 'Modeled atmospheric estimate for selected Indian coordinates (not a physical monitoring station).',
      }
      return [...prev, nextItem]
    })
  }, [])

  const removeLocation = useCallback((locationId: string) => {
    setLocations((prev) => {
      if (prev.length <= 1) return prev
      return prev.filter((item) => item.id !== locationId)
    })
  }, [])

  const resetLocations = useCallback(() => {
    setLocations(MONITORED_REGIONS)
  }, [])

  return {
    locations,
    addLocation,
    removeLocation,
    resetLocations,
  }
}
