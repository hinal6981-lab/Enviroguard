import { useState } from 'react'
import { AlertCircle, RefreshCw } from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Panel } from '@/components/ui/Panel'
import { useAirQualityHistory } from '@/hooks/useAirQuality'
import { cn } from '@/lib/cn'
import { formatTimestamp } from '@/services/airQuality/aqiScale'
import {
  HISTORY_RANGE_OPTIONS,
  TREND_METRIC_OPTIONS,
} from '@/services/airQuality/config'
import type {
  HistoryRange,
  MonitoredRegionConfig,
  TrendMetricKey,
} from '@/types/airQuality'

interface TooltipEntry {
  value?: number | null
  payload?: {
    timestamp: string
    value: number | null
  }
}

function TrendTooltip({
  active,
  payload,
  metricLabel,
  unit,
  providerName,
}: {
  active?: boolean
  payload?: TooltipEntry[]
  metricLabel: string
  unit: string
  providerName: string
}) {
  if (!active || !payload || payload.length === 0) return null
  const point = payload[0]?.payload
  if (!point) return null

  return (
    <div className="rounded-lg border border-border-subtle bg-surface p-3 text-xs shadow-md">
      <p className="font-semibold text-ink-strong">
        {formatTimestamp(point.timestamp)}
      </p>
      <p className="mt-1 text-forest-600 font-bold tabular-nums">
        {point.value === null
          ? `${metricLabel}: Missing data`
          : `${metricLabel}: ${point.value} ${unit}`}
      </p>
      <p className="mt-1 text-[11px] text-ink-subtle">{providerName}</p>
    </div>
  )
}

export function AirQualityTrendPanel({
  regions,
  defaultRange = '7d',
  defaultMetric = 'pm2_5',
}: {
  regions: MonitoredRegionConfig[]
  defaultRange?: HistoryRange
  defaultMetric?: TrendMetricKey
}) {
  const [rangeOverride, setRange] = useState<HistoryRange | null>(null)
  const [metricOverride, setMetric] = useState<TrendMetricKey | null>(null)
  const [locationId, setLocationId] = useState<string>('all')

  const range = rangeOverride ?? defaultRange
  const metric = metricOverride ?? defaultMetric

  const effectiveLocationId =
    locationId === 'all' || regions.some((r) => r.id === locationId)
      ? locationId
      : 'all'

  const { data, isLoading, isRefreshing, error, refresh } =
    useAirQualityHistory(effectiveLocationId, metric, range, regions)

  const hasValidPoints =
    data?.points.some((point) => point.value !== null) ?? false

  return (
    <Panel
      title="Historical Air Quality Trends"
      subtitle={
        data
          ? `${data.metricLabel} · ${data.locationName}`
          : 'Loading historical measurements from Open-Meteo / CAMS'
      }
      action={
        <button
          type="button"
          onClick={refresh}
          disabled={isLoading || isRefreshing}
          aria-label="Refresh historical chart"
          className="inline-flex items-center gap-1.5 rounded-lg border border-border-input bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-muted disabled:opacity-60"
        >
          <RefreshCw
            size={13}
            aria-hidden="true"
            className={cn(isRefreshing && 'animate-spin')}
          />
          Refresh
        </button>
      }
    >
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div
          className="inline-flex rounded-lg border border-border-input bg-canvas p-0.5"
          role="group"
          aria-label="Time range"
        >
          {HISTORY_RANGE_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setRange(option.value)}
              className={cn(
                'rounded-md px-2.5 py-1 text-xs font-semibold transition-colors',
                range === option.value
                  ? 'bg-forest-600 text-surface'
                  : 'text-ink-muted hover:text-forest-600',
              )}
            >
              {option.label}
            </button>
          ))}
        </div>

        <select
          aria-label="Select pollutant or index"
          value={metric}
          onChange={(event) => setMetric(event.target.value as TrendMetricKey)}
          className="rounded-lg border border-border-input bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-secondary focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-forest-600"
        >
          {TREND_METRIC_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Select region"
          value={effectiveLocationId}
          onChange={(event) => setLocationId(event.target.value)}
          className="rounded-lg border border-border-input bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-secondary focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-forest-600"
        >
          <option value="all">All Selected Locations (Mean)</option>
          {regions.map((region) => (
            <option key={region.id} value={region.id}>
              {region.name}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-5 h-60 w-full sm:h-64">
        {isLoading && !data ? (
          <div className="flex h-full items-center justify-center rounded-xl bg-surface-muted text-xs text-ink-subtle">
            Loading historical series...
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex h-full flex-col items-center justify-center gap-2 rounded-xl border border-status-danger-dot/25 bg-status-danger-bg/60 px-4 text-center text-xs text-status-danger-text"
          >
            <AlertCircle size={20} aria-hidden="true" />
            <p>{error}</p>
            <button
              type="button"
              onClick={refresh}
              className="rounded-md bg-surface px-3 py-1 font-semibold hover:bg-canvas"
            >
              Retry
            </button>
          </div>
        ) : !data || !hasValidPoints ? (
          <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-border-input bg-surface-muted text-xs text-ink-subtle">
            No historical measurements available for this selection.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data.points}
              margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
            >
              <defs>
                <linearGradient id="egTrendFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#5b8b6b" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="#5b8b6b" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#edf0ec"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: '#7f8b81' }}
                tickLine={false}
                axisLine={false}
                minTickGap={24}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#7f8b81' }}
                tickLine={false}
                axisLine={false}
                width={48}
              />
              <Tooltip
                content={
                  <TrendTooltip
                    metricLabel={data.metricLabel}
                    unit={data.unit}
                    providerName={data.providerName}
                  />
                }
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke="#4d8060"
                strokeWidth={2.5}
                fill="url(#egTrendFill)"
                connectNulls={false}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-ink-muted">
        <span className="inline-flex items-center gap-2 font-medium">
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 rounded-full bg-sage-600"
          />
          {data ? `${data.metricLabel} (${data.unit})` : 'Historical series'}
        </span>
        <span className="text-[11px] text-ink-subtle sm:ml-auto">
          {data
            ? `Source: ${data.providerName}${data.fromCache ? ' · cached' : ''} · gaps indicate missing data`
            : 'Open-Meteo / CAMS historical model'}
        </span>
      </div>
    </Panel>
  )
}
