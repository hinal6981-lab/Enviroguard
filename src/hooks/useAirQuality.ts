import { useCallback, useEffect, useState } from 'react'
import {
  getAirQualityHistory,
  getAirQualitySnapshot,
  getMultiRegionHistory,
} from '@/services/airQuality/airQualityService'
import type {
  AirQualitySnapshot,
  HistoricalSeries,
  HistoryRange,
  MonitoredRegionConfig,
  MultiRegionHistorySeries,
  TrendMetricKey,
} from '@/types/airQuality'

interface AsyncState<T> {
  data: T | null
  isLoading: boolean
  isRefreshing: boolean
  error: string | null
  refresh: () => void
}

interface RequestState<T> {
  data: T | null
  error: string | null
  resolvedKey: string | null
}

export function useAirQualitySnapshot(
  regions?: MonitoredRegionConfig[],
): AsyncState<AirQualitySnapshot> {
  const [refreshTick, setRefreshTick] = useState(0)
  const regionSig = regions ? regions.map((r) => r.id).join(',') : 'default'
  const requestKey = `snapshot:${regionSig}:${refreshTick}`

  const [state, setState] = useState<RequestState<AirQualitySnapshot>>({
    data: null,
    error: null,
    resolvedKey: null,
  })

  useEffect(() => {
    const controller = new AbortController()
    const isManualRefresh = refreshTick > 0

    getAirQualitySnapshot({
      regions,
      forceRefresh: isManualRefresh,
      signal: controller.signal,
    })
      .then((snapshot) => {
        if (controller.signal.aborted) return
        setState({
          data: snapshot,
          error: null,
          resolvedKey: requestKey,
        })
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to load air-quality data right now.'
        setState((prev) => ({
          data: prev.data,
          error: message,
          resolvedKey: requestKey,
        }))
      })

    return () => {
      controller.abort()
    }
  }, [refreshTick, regionSig, regions, requestKey])

  const refresh = useCallback(() => {
    setRefreshTick((tick) => tick + 1)
  }, [])

  const isPending = state.resolvedKey !== requestKey

  return {
    data: state.data,
    isLoading: isPending && state.data === null,
    isRefreshing: isPending && state.data !== null,
    error: state.error,
    refresh,
  }
}

export function useAirQualityHistory(
  locationId: string,
  metric: TrendMetricKey,
  range: HistoryRange,
  regions?: MonitoredRegionConfig[],
): AsyncState<HistoricalSeries> {
  const [refreshTick, setRefreshTick] = useState(0)
  const regionSig = regions ? regions.map((r) => r.id).join(',') : 'default'
  const requestKey = `history:${regionSig}:${locationId}:${metric}:${range}:${refreshTick}`

  const [state, setState] = useState<RequestState<HistoricalSeries>>({
    data: null,
    error: null,
    resolvedKey: null,
  })

  useEffect(() => {
    const controller = new AbortController()
    const isManualRefresh = refreshTick > 0

    getAirQualityHistory({
      locationId,
      metric,
      range,
      regions,
      forceRefresh: isManualRefresh,
      signal: controller.signal,
    })
      .then((series) => {
        if (controller.signal.aborted) return
        setState({
          data: series,
          error: null,
          resolvedKey: requestKey,
        })
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to load historical readings right now.'
        setState((prev) => ({
          data: prev.data,
          error: message,
          resolvedKey: requestKey,
        }))
      })

    return () => {
      controller.abort()
    }
  }, [locationId, metric, range, refreshTick, regionSig, regions, requestKey])

  const refresh = useCallback(() => {
    setRefreshTick((tick) => tick + 1)
  }, [])

  const isPending = state.resolvedKey !== requestKey

  return {
    data: state.data,
    isLoading: isPending && state.data === null,
    isRefreshing: isPending && state.data !== null,
    error: state.error,
    refresh,
  }
}

export function useMultiRegionHistory(
  metric: TrendMetricKey,
  range: HistoryRange,
  regions?: MonitoredRegionConfig[],
): AsyncState<MultiRegionHistorySeries> {
  const [refreshTick, setRefreshTick] = useState(0)
  const regionSig = regions ? regions.map((r) => r.id).join(',') : 'default'
  const requestKey = `multi-history:${regionSig}:${metric}:${range}:${refreshTick}`

  const [state, setState] = useState<RequestState<MultiRegionHistorySeries>>({
    data: null,
    error: null,
    resolvedKey: null,
  })

  useEffect(() => {
    const controller = new AbortController()
    const isManualRefresh = refreshTick > 0

    getMultiRegionHistory({
      metric,
      range,
      regions,
      forceRefresh: isManualRefresh,
      signal: controller.signal,
    })
      .then((series) => {
        if (controller.signal.aborted) return
        setState({
          data: series,
          error: null,
          resolvedKey: requestKey,
        })
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to load multi-region historical data right now.'
        setState((prev) => ({
          data: prev.data,
          error: message,
          resolvedKey: requestKey,
        }))
      })

    return () => {
      controller.abort()
    }
  }, [metric, range, refreshTick, regionSig, regions, requestKey])

  const refresh = useCallback(() => {
    setRefreshTick((tick) => tick + 1)
  }, [])

  const isPending = state.resolvedKey !== requestKey

  return {
    data: state.data,
    isLoading: isPending && state.data === null,
    isRefreshing: isPending && state.data !== null,
    error: state.error,
    refresh,
  }
}
