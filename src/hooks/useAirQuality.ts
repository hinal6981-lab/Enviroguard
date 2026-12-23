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
  dataSignature: string | null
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
    dataSignature: null,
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
          dataSignature: regionSig,
        })
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to load air-quality data right now.'
        setState((prev) => ({
          data: prev.dataSignature === regionSig ? prev.data : null,
          error: message,
          resolvedKey: requestKey,
          dataSignature: prev.dataSignature === regionSig ? regionSig : null,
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
  const activeData = state.dataSignature === regionSig ? state.data : null

  return {
    data: activeData,
    isLoading: isPending && activeData === null,
    isRefreshing: isPending && activeData !== null,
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
  const querySig = `${regionSig}:${locationId}:${metric}:${range}`
  const requestKey = `history:${querySig}:${refreshTick}`

  const [state, setState] = useState<RequestState<HistoricalSeries>>({
    data: null,
    error: null,
    resolvedKey: null,
    dataSignature: null,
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
          dataSignature: querySig,
        })
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to load historical readings right now.'
        setState((prev) => ({
          data: prev.dataSignature === querySig ? prev.data : null,
          error: message,
          resolvedKey: requestKey,
          dataSignature: prev.dataSignature === querySig ? querySig : null,
        }))
      })

    return () => {
      controller.abort()
    }
  }, [locationId, metric, querySig, range, refreshTick, regionSig, regions, requestKey])

  const refresh = useCallback(() => {
    setRefreshTick((tick) => tick + 1)
  }, [])

  const isPending = state.resolvedKey !== requestKey
  const activeData = state.dataSignature === querySig ? state.data : null

  return {
    data: activeData,
    isLoading: isPending && activeData === null,
    isRefreshing: isPending && activeData !== null,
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
  const querySig = `${regionSig}:${metric}:${range}`
  const requestKey = `multi-history:${querySig}:${refreshTick}`

  const [state, setState] = useState<RequestState<MultiRegionHistorySeries>>({
    data: null,
    error: null,
    resolvedKey: null,
    dataSignature: null,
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
          dataSignature: querySig,
        })
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to load multi-region historical data right now.'
        setState((prev) => ({
          data: prev.dataSignature === querySig ? prev.data : null,
          error: message,
          resolvedKey: requestKey,
          dataSignature: prev.dataSignature === querySig ? querySig : null,
        }))
      })

    return () => {
      controller.abort()
    }
  }, [metric, querySig, range, refreshTick, regionSig, regions, requestKey])

  const refresh = useCallback(() => {
    setRefreshTick((tick) => tick + 1)
  }, [])

  const isPending = state.resolvedKey !== requestKey
  const activeData = state.dataSignature === querySig ? state.data : null

  return {
    data: activeData,
    isLoading: isPending && activeData === null,
    isRefreshing: isPending && activeData !== null,
    error: state.error,
    refresh,
  }
}
