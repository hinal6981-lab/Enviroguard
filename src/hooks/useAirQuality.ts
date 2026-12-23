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

export function useAirQualitySnapshot(): AsyncState<AirQualitySnapshot> {
  const [refreshTick, setRefreshTick] = useState(0)
  const requestKey = `snapshot:${refreshTick}`

  const [state, setState] = useState<RequestState<AirQualitySnapshot>>({
    data: null,
    error: null,
    resolvedKey: null,
  })

  useEffect(() => {
    const controller = new AbortController()
    const isManualRefresh = refreshTick > 0

    getAirQualitySnapshot({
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
  }, [refreshTick, requestKey])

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
): AsyncState<HistoricalSeries> {
  const [refreshTick, setRefreshTick] = useState(0)
  const requestKey = `history:${locationId}:${metric}:${range}:${refreshTick}`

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
  }, [locationId, metric, range, refreshTick, requestKey])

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
): AsyncState<MultiRegionHistorySeries> {
  const [refreshTick, setRefreshTick] = useState(0)
  const requestKey = `multi-history:${metric}:${range}:${refreshTick}`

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
  }, [metric, range, refreshTick, requestKey])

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
