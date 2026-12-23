import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '@/features/auth/useAuth'
import { MONITORED_REGIONS } from '@/services/airQuality/config'
import type { IndiaPlaceResult } from '@/services/geocoding/openMeteoGeocoding'
import {
  fetchUserPreferences,
  upsertUserTrackedLocations,
} from '@/services/supabase/preferencesRepository'
import type { MonitoredRegionConfig } from '@/types/airQuality'

const STORAGE_KEY = 'enviroguard:tracked-locations:v1'

function loadLocalTrackedLocations(): MonitoredRegionConfig[] {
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

function saveLocalTrackedLocations(locations: MonitoredRegionConfig[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(locations))
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function useTrackedLocations() {
  const { user, isConfigured } = useAuth()
  const isSyncedWithAccount = Boolean(user && isConfigured)
  const currentUserId = isSyncedWithAccount && user ? user.id : null

  const [localLocations, setLocalLocations] = useState<MonitoredRegionConfig[]>(
    () => loadLocalTrackedLocations(),
  )
  const [remoteState, setRemoteState] = useState<{
    userId: string | null
    locations: MonitoredRegionConfig[]
  }>({
    userId: null,
    locations: MONITORED_REGIONS,
  })
  const [syncError, setSyncError] = useState<string | null>(null)

  const activeUserIdRef = useRef<string | null>(currentUserId)
  const syncRequestIdRef = useRef(0)

  useEffect(() => {
    if (!isSyncedWithAccount) {
      saveLocalTrackedLocations(localLocations)
    }
  }, [localLocations, isSyncedWithAccount])

  useEffect(() => {
    activeUserIdRef.current = currentUserId
    const requestId = ++syncRequestIdRef.current

    if (!currentUserId) {
      void Promise.resolve().then(() => {
        if (syncRequestIdRef.current !== requestId) return
        setRemoteState({ userId: null, locations: MONITORED_REGIONS })
        setSyncError(null)
      })
      return
    }

    fetchUserPreferences(currentUserId)
      .then((prefs) => {
        if (
          syncRequestIdRef.current !== requestId ||
          activeUserIdRef.current !== currentUserId
        ) {
          return
        }
        setRemoteState({
          userId: currentUserId,
          locations: prefs.trackedLocations ?? MONITORED_REGIONS,
        })
        setSyncError(null)
      })
      .catch((err: unknown) => {
        if (
          syncRequestIdRef.current !== requestId ||
          activeUserIdRef.current !== currentUserId
        ) {
          return
        }
        setSyncError(
          err instanceof Error
            ? err.message
            : 'Unable to load saved locations from your account.',
        )
      })
  }, [currentUserId])

  const locations = isSyncedWithAccount
    ? remoteState.userId === currentUserId
      ? remoteState.locations
      : MONITORED_REGIONS
    : localLocations

  const isLoadingSync =
    isSyncedWithAccount && remoteState.userId !== currentUserId && !syncError

  const locationsRef = useRef<MonitoredRegionConfig[]>(locations)
  useEffect(() => {
    locationsRef.current = locations
  }, [locations])

  const isLoadingSyncRef = useRef(isLoadingSync)
  useEffect(() => {
    isLoadingSyncRef.current = isLoadingSync
  }, [isLoadingSync])

  const persistAccountLocations = useCallback(
    (
      targetUserId: string,
      nextLocations: MonitoredRegionConfig[],
      previousLocations: MonitoredRegionConfig[],
      errorMessage: string,
    ) => {
      locationsRef.current = nextLocations
      setRemoteState({ userId: targetUserId, locations: nextLocations })
      setSyncError(null)

      void upsertUserTrackedLocations(targetUserId, nextLocations).catch(() => {
        if (activeUserIdRef.current !== targetUserId) return
        locationsRef.current = previousLocations
        setRemoteState({ userId: targetUserId, locations: previousLocations })
        setSyncError(errorMessage)
      })
    },
    [],
  )

  const addLocation = useCallback(
    (place: IndiaPlaceResult) => {
      if (isLoadingSyncRef.current) return

      const current = locationsRef.current
      if (current.some((item) => item.id === place.id)) {
        return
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
      const next = [...current, nextItem]

      if (!currentUserId) {
        setLocalLocations(next)
        return
      }

      persistAccountLocations(
        currentUserId,
        next,
        current,
        'Unable to save location to your account. Reverted to previous list.',
      )
    },
    [currentUserId, persistAccountLocations],
  )

  const removeLocation = useCallback(
    (locationId: string) => {
      if (isLoadingSyncRef.current) return

      const current = locationsRef.current
      if (current.length <= 1) return
      const next = current.filter((item) => item.id !== locationId)
      if (next.length === current.length) return

      if (!currentUserId) {
        setLocalLocations(next)
        return
      }

      persistAccountLocations(
        currentUserId,
        next,
        current,
        'Unable to remove location from your account. Reverted to previous list.',
      )
    },
    [currentUserId, persistAccountLocations],
  )

  const resetLocations = useCallback(() => {
    if (isLoadingSyncRef.current) return

    if (!currentUserId) {
      setLocalLocations(MONITORED_REGIONS)
      return
    }

    const current = locationsRef.current
    persistAccountLocations(
      currentUserId,
      MONITORED_REGIONS,
      current,
      'Unable to reset saved locations in your account.',
    )
  }, [currentUserId, persistAccountLocations])

  return {
    locations,
    isSyncedWithAccount,
    isLoadingSync,
    syncError,
    addLocation,
    removeLocation,
    resetLocations,
  }
}
