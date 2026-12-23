import { useCallback, useEffect, useState } from 'react'
import {
  fetchOfficialStations,
  type OfficialStation,
} from '@/services/airQuality/officialStationsService'

interface OfficialStationsState {
  stations: OfficialStation[]
  isConfigured: boolean
  isLoading: boolean
  error: string | null
  refresh: () => void
}

export function useOfficialStations(stateFilter?: string): OfficialStationsState {
  const [refreshTick, setRefreshTick] = useState(0)
  const normalizedState = stateFilter?.trim() || 'all'
  const requestKey = `official:${normalizedState}:${refreshTick}`

  const [state, setState] = useState<{
    stations: OfficialStation[]
    isConfigured: boolean
    error: string | null
    resolvedKey: string | null
  }>({
    stations: [],
    isConfigured: true,
    error: null,
    resolvedKey: null,
  })

  useEffect(() => {
    let isMounted = true

    fetchOfficialStations({
      state: normalizedState === 'all' ? undefined : normalizedState,
    })
      .then((result) => {
        if (!isMounted) return
        setState({
          stations: result.stations,
          isConfigured: result.isConfigured,
          error: result.error,
          resolvedKey: requestKey,
        })
      })
      .catch(() => {
        if (!isMounted) return
        setState((prev) => ({
          stations: prev.stations,
          isConfigured: prev.isConfigured,
          error: 'Unable to load official monitoring stations.',
          resolvedKey: requestKey,
        }))
      })

    return () => {
      isMounted = false
    }
  }, [normalizedState, requestKey])

  const refresh = useCallback(() => {
    setRefreshTick((tick) => tick + 1)
  }, [])

  return {
    stations: state.stations,
    isConfigured: state.isConfigured,
    isLoading: state.resolvedKey !== requestKey,
    error: state.error,
    refresh,
  }
}
