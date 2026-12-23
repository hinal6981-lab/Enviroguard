import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertCircle,
  Droplets,
  Radio,
  RefreshCw,
  Wind,
} from 'lucide-react'
import { AirQualityTrendPanel } from '@/features/dashboard/components/AirQualityTrendPanel'
import { MetricCard } from '@/features/dashboard/components/MetricCard'
import { MonitoredLocationsPanel } from '@/features/dashboard/components/MonitoredLocationsPanel'
import { RecentAlertsPanel } from '@/features/dashboard/components/RecentAlertsPanel'
import { useAlertPreferences } from '@/features/alerts/hooks/useAlertPreferences'
import { useAuth } from '@/features/auth/useAuth'
import { useAirQualitySnapshot } from '@/hooks/useAirQuality'
import { useOfficialStations } from '@/hooks/useOfficialStations'
import { useTrackedLocations } from '@/hooks/useTrackedLocations'
import { cn } from '@/lib/cn'
import { generateAlertsFromSnapshot } from '@/services/airQuality/alertRules'
import { classifyUsAqi } from '@/services/airQuality/aqiScale'
import {
  DEFAULT_USER_PREFERENCES,
  fetchUserPreferences,
  type UserPreferences,
} from '@/services/supabase/preferencesRepository'
import type { MetricItem } from '@/types/enviroguard'

export function DashboardPage() {
  const { user, isConfigured } = useAuth()
  const [savedPrefs, setSavedPrefs] = useState<{
    userId: string
    prefs: UserPreferences
  } | null>(null)

  useEffect(() => {
    const targetUserId = user && isConfigured ? user.id : null
    let active = true

    if (!targetUserId) {
      void Promise.resolve().then(() => {
        if (!active) return
        setSavedPrefs(null)
      })
      return () => {
        active = false
      }
    }

    fetchUserPreferences(targetUserId)
      .then((prefs) => {
        if (!active) return
        setSavedPrefs({ userId: targetUserId, prefs })
      })
      .catch(() => {
        // Fallback silently to defaults if preferences fail to load
      })

    return () => {
      active = false
    }
  }, [isConfigured, user])

  const activePrefs =
    user?.id && savedPrefs?.userId === user.id
      ? savedPrefs.prefs
      : DEFAULT_USER_PREFERENCES

  const {
    locations: trackedLocations,
    isSyncedWithAccount,
    isLoadingSync,
    syncError,
    addLocation,
    removeLocation,
  } = useTrackedLocations()
  const { data, isLoading, isRefreshing, error, refresh } =
    useAirQualitySnapshot(trackedLocations)
  const officialState = useOfficialStations()
  const { thresholds, dismissedIds } = useAlertPreferences()

  const aqiClassification = classifyUsAqi(data?.averageAqi ?? null)
  const generatedAlerts = useMemo(
    () =>
      generateAlertsFromSnapshot(data, thresholds).filter(
        (alert) => !dismissedIds.includes(alert.id),
      ),
    [data, thresholds, dismissedIds],
  )

  const liveMetrics: MetricItem[] = [
    {
      id: 'average-aqi',
      title: 'Average US AQI',
      value: isLoading && !data
        ? '...'
        : data?.averageAqi !== null && data?.averageAqi !== undefined
          ? String(data.averageAqi)
          : 'Data unavailable',
      status: data?.averageAqi !== null && data?.averageAqi !== undefined
        ? aqiClassification.shortLabel
        : 'Unavailable',
      detail: data
        ? `Mean across ${trackedLocations.length} selected location(s)`
        : 'Open-Meteo us_aqi (model)',
      icon: Wind,
      tone: aqiClassification.tone,
    },
    {
      id: 'pm25-level',
      title: 'PM2.5 Level',
      value: isLoading && !data
        ? '...'
        : data?.averagePm25 !== null && data?.averagePm25 !== undefined
          ? String(data.averagePm25)
          : 'Data unavailable',
      unit:
        data?.averagePm25 !== null && data?.averagePm25 !== undefined
          ? data.pm25Unit
          : undefined,
      status:
        data?.averagePm25 !== null && data?.averagePm25 !== undefined
          ? data.averagePm25 >= 90
            ? 'Critical'
            : data.averagePm25 >= 60
              ? 'Warning'
              : 'Within Guideline'
          : 'Unavailable',
      detail: 'Open-Meteo / CAMS atmospheric mean',
      icon: Activity,
      tone:
        data?.averagePm25 !== null && data?.averagePm25 !== undefined
          ? data.averagePm25 >= 90
            ? 'danger'
            : data.averagePm25 >= 60
              ? 'moderate'
              : 'good'
          : 'info',
    },
    {
      id: 'active-stations',
      title: 'Official Stations',
      value: officialState.isLoading
        ? '...'
        : officialState.stations.length > 0
          ? String(officialState.stations.length)
          : 'Data unavailable',
      status:
        officialState.stations.length > 0
          ? 'Verified'
          : 'Proxy Ready',
      detail:
        officialState.stations.length > 0
          ? 'CPCB / OpenAQ v3 stations in Supabase'
          : 'Deploy Edge Functions + API keys to sync',
      icon: Radio,
      tone: officialState.stations.length > 0 ? 'good' : 'info',
    },
    {
      id: 'humidity',
      title: 'Humidity',
      value: isLoading && !data
        ? '...'
        : data?.averageHumidity !== null && data?.averageHumidity !== undefined
          ? String(data.averageHumidity)
          : 'Data unavailable',
      unit:
        data?.averageHumidity !== null && data?.averageHumidity !== undefined
          ? data.humidityUnit
          : undefined,
      status:
        data?.averageHumidity !== null && data?.averageHumidity !== undefined
          ? 'Available'
          : 'Unavailable',
      detail: 'Open-Meteo Weather model mean',
      icon: Droplets,
      tone: 'info',
    },
  ]

  return (
    <div id="dashboard" className="space-y-5 lg:space-y-6">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-bold tracking-[0.12em] text-sage-400 uppercase">
            Environmental Overview
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-ink-strong sm:text-[26px]">
            Regional Air Quality
          </h1>
          <p className="mt-1 text-sm text-ink-subtle">
            India-wide air-quality overview — add or remove any Indian city to inspect modeled estimates alongside synced official stations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={refresh}
            disabled={isLoading || isRefreshing}
            className="inline-flex w-fit items-center gap-2 rounded-lg border border-border-input bg-surface px-3.5 py-2 text-xs font-semibold text-ink-secondary transition-colors hover:bg-surface-muted disabled:opacity-60"
          >
            <RefreshCw
              size={14}
              aria-hidden="true"
              className={cn(isRefreshing && 'animate-spin')}
            />
            <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-status-danger-dot/30 bg-status-danger-bg px-4 py-3 text-xs text-status-danger-text"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <AlertCircle size={16} aria-hidden="true" />
            {error}
          </span>
          <button
            type="button"
            onClick={refresh}
            className="rounded-md bg-surface px-3 py-1 font-semibold hover:bg-canvas"
          >
            Retry
          </button>
        </div>
      )}

      <section
        aria-label="Key environmental metrics"
        className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4"
      >
        {liveMetrics.map((metric) => (
          <MetricCard key={metric.id} metric={metric} />
        ))}
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(320px,1fr)]">
        <AirQualityTrendPanel
          regions={trackedLocations}
          defaultRange={activePrefs.defaultHistoryRange}
          defaultMetric={activePrefs.defaultTrendMetric}
        />
        <MonitoredLocationsPanel
          locations={data?.locations ?? []}
          isLoading={isLoading}
          isSyncedWithAccount={isSyncedWithAccount}
          isLoadingSync={isLoadingSync}
          syncError={syncError}
          onAddLocation={addLocation}
          onRemoveLocation={removeLocation}
        />
      </section>

      {activePrefs.showRecentAlerts && (
        <RecentAlertsPanel
          alerts={generatedAlerts}
          isLoading={isLoading}
          hasData={data !== null}
        />
      )}
    </div>
  )
}
