import { useEffect, useMemo, useState } from 'react'
import { AlertCircle } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { AnalyticsFiltersBar } from '@/features/analytics/components/AnalyticsFiltersBar'
import { EnvironmentalInsightsPanel } from '@/features/analytics/components/EnvironmentalInsightsPanel'
import { LocationComparisonChart } from '@/features/analytics/components/LocationComparisonChart'
import { PollutantOverviewGrid } from '@/features/analytics/components/PollutantOverviewGrid'
import { PollutantVariationPanel } from '@/features/analytics/components/PollutantVariationPanel'
import { ReportExportPanel } from '@/features/analytics/components/ReportExportPanel'
import { TrendComparisonChart } from '@/features/analytics/components/TrendComparisonChart'
import {
  computeRegionVariationStats,
  generateFactualInsights,
} from '@/features/analytics/utils/analyticsUtils'
import { useAuth } from '@/features/auth/useAuth'
import {
  useAirQualitySnapshot,
  useMultiRegionHistory,
} from '@/hooks/useAirQuality'
import { useTrackedLocations } from '@/hooks/useTrackedLocations'
import { TREND_METRIC_OPTIONS } from '@/services/airQuality/config'
import {
  fetchUserPreferences,
  type UserPreferences,
} from '@/services/supabase/preferencesRepository'
import type { IndiaPlaceResult } from '@/services/geocoding/openMeteoGeocoding'
import type { HistoryRange, TrendMetricKey } from '@/types/airQuality'

const DEFAULT_METRIC: TrendMetricKey = 'pm2_5'
const DEFAULT_RANGE: HistoryRange = '7d'

export function AnalyticsPage() {
  const { user } = useAuth()
  const {
    locations: trackedLocations,
    addLocation,
    removeLocation,
  } = useTrackedLocations()
  const [savedPrefs, setSavedPrefs] = useState<{
    userId: string
    prefs: UserPreferences
  } | null>(null)
  const [userRegionOverride, setUserRegionOverride] = useState<string[] | null>(
    null,
  )
  const [metric, setMetric] = useState<TrendMetricKey>(DEFAULT_METRIC)
  const [userRangeOverride, setUserRangeOverride] =
    useState<HistoryRange | null>(null)

  useEffect(() => {
    const targetUserId = user?.id ?? null
    let active = true

    if (!targetUserId) {
      void Promise.resolve().then(() => {
        if (!active) return
        setSavedPrefs(null)
        setUserRegionOverride(null)
        setUserRangeOverride(null)
      })
      return () => {
        active = false
      }
    }

    fetchUserPreferences(targetUserId)
      .then((prefs) => {
        if (!active) return
        setSavedPrefs({ userId: targetUserId, prefs })
        setUserRegionOverride(null)
        setUserRangeOverride(null)
      })
      .catch(() => {
        // Fallback silently to default analytics filters if preferences fail to load
      })
    return () => {
      active = false
    }
  }, [user?.id])

  const trackedLocationIds = useMemo(
    () => trackedLocations.map((region) => region.id),
    [trackedLocations],
  )
  const activeSavedPrefs =
    user?.id && savedPrefs?.userId === user.id ? savedPrefs.prefs : null
  const savedValidRegionIds =
    activeSavedPrefs?.defaultRegions.filter((id) =>
      trackedLocationIds.includes(id),
    ) ?? []
  const defaultRegionIds =
    savedValidRegionIds.length > 0 ? savedValidRegionIds : trackedLocationIds
  const defaultRange = activeSavedPrefs?.defaultHistoryRange ?? DEFAULT_RANGE

  const selectedRegionIds = useMemo(() => {
    const raw = userRegionOverride ?? defaultRegionIds
    const valid = raw.filter((id) => trackedLocationIds.includes(id))
    return valid.length > 0 ? valid : trackedLocationIds
  }, [defaultRegionIds, trackedLocationIds, userRegionOverride])
  const range = userRangeOverride ?? defaultRange

  const snapshotState = useAirQualitySnapshot(trackedLocations)
  const historyState = useMultiRegionHistory(metric, range, trackedLocations)

  const metricMeta =
    TREND_METRIC_OPTIONS.find((item) => item.value === metric) ??
    TREND_METRIC_OPTIONS[1]

  const allLocations = useMemo(
    () => snapshotState.data?.locations ?? [],
    [snapshotState.data],
  )

  const selectedLocations = useMemo(
    () => allLocations.filter((loc) => selectedRegionIds.includes(loc.id)),
    [allLocations, selectedRegionIds],
  )

  const variationStats = useMemo(
    () =>
      computeRegionVariationStats(
        historyState.data,
        allLocations,
        selectedRegionIds,
      ),
    [historyState.data, allLocations, selectedRegionIds],
  )

  const resolvedUnit = historyState.data?.unit ?? metricMeta.defaultUnit

  const insights = useMemo(
    () =>
      generateFactualInsights({
        locations: allLocations,
        selectedRegionIds,
        metric,
        metricLabel: metricMeta.shortLabel,
        unit: resolvedUnit,
        history: historyState.data,
        stats: variationStats,
        range,
      }),
    [
      allLocations,
      selectedRegionIds,
      metric,
      metricMeta.shortLabel,
      resolvedUnit,
      historyState.data,
      variationStats,
      range,
    ],
  )

  const handleToggleRegion = (regionId: string) => {
    setUserRegionOverride((prev) => {
      const current = prev ?? defaultRegionIds
      if (current.includes(regionId)) {
        return current.length === 1
          ? current
          : current.filter((id) => id !== regionId)
      }
      return [...current, regionId]
    })
  }

  const handleAddLocation = (place: IndiaPlaceResult) => {
    addLocation(place)
    setUserRegionOverride((prev) => {
      const current = prev ?? defaultRegionIds
      return current.includes(place.id) ? current : [...current, place.id]
    })
  }

  const handleRemoveLocation = (regionId: string) => {
    removeLocation(regionId)
    setUserRegionOverride((prev) => {
      if (!prev) return null
      const next = prev.filter((id) => id !== regionId)
      return next.length > 0 ? next : null
    })
  }

  const handleClearFilters = () => {
    setUserRegionOverride(null)
    setMetric(DEFAULT_METRIC)
    setUserRangeOverride(null)
  }

  const handleRefreshAll = () => {
    snapshotState.refresh()
    historyState.refresh()
  }

  const hasCustomFilters =
    userRegionOverride !== null ||
    metric !== DEFAULT_METRIC ||
    userRangeOverride !== null

  const isRefreshing = snapshotState.isRefreshing || historyState.isRefreshing

  return (
    <div className="space-y-5 lg:space-y-6">
      <PageHeader
        eyebrow="Pollutant Intelligence and Reports"
        title="Analytics"
        description="Compare modeled air quality metrics, examine historical trends, inspect factual insights and export CSV reports."
      />

      {snapshotState.error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-status-danger-dot/30 bg-status-danger-bg px-4 py-3 text-xs text-status-danger-text"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <AlertCircle size={16} aria-hidden="true" />
            {snapshotState.error}
          </span>
          <button
            type="button"
            onClick={snapshotState.refresh}
            className="rounded-md bg-surface px-3 py-1 font-semibold hover:bg-canvas"
          >
            Retry
          </button>
        </div>
      )}

      <AnalyticsFiltersBar
        regions={trackedLocations}
        selectedRegionIds={selectedRegionIds}
        metric={metric}
        range={range}
        isRefreshing={isRefreshing}
        isLoading={snapshotState.isLoading || historyState.isLoading}
        hasCustomFilters={hasCustomFilters}
        onToggleRegion={handleToggleRegion}
        onAddLocation={handleAddLocation}
        onRemoveLocation={handleRemoveLocation}
        onMetricChange={setMetric}
        onRangeChange={setUserRangeOverride}
        onClearFilters={handleClearFilters}
        onRefresh={handleRefreshAll}
      />

      <PollutantOverviewGrid
        locations={selectedLocations}
        isLoading={snapshotState.isLoading}
      />

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(320px,1fr)]">
        <TrendComparisonChart
          series={historyState.data}
          regions={trackedLocations}
          selectedRegionIds={selectedRegionIds}
          isLoading={historyState.isLoading}
          error={historyState.error}
          onRetry={historyState.refresh}
        />
        <LocationComparisonChart
          locations={selectedLocations}
          metric={metric}
          metricLabel={metricMeta.shortLabel}
          unit={resolvedUnit}
          isLoading={snapshotState.isLoading}
        />
      </section>

      <PollutantVariationPanel
        stats={variationStats}
        metricLabel={metricMeta.shortLabel}
        unit={resolvedUnit}
        range={range}
        isLoading={historyState.isLoading}
      />

      <EnvironmentalInsightsPanel insights={insights} />

      <ReportExportPanel
        series={historyState.data}
        locations={allLocations}
        regions={trackedLocations}
        selectedRegionIds={selectedRegionIds}
      />
    </div>
  )
}
