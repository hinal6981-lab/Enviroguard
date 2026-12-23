import { useMemo } from 'react'
import { AlertCircle } from 'lucide-react'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Panel } from '@/components/ui/Panel'
import {
  getRangeLabel,
  REGION_SERIES_COLORS,
} from '@/features/analytics/utils/analyticsUtils'
import { formatTimestamp } from '@/services/airQuality/aqiScale'
import { MONITORED_REGIONS } from '@/services/airQuality/config'
import type { MultiRegionHistorySeries } from '@/types/airQuality'

interface TrendComparisonChartProps {
  series: MultiRegionHistorySeries | null
  selectedRegionIds: string[]
  isLoading: boolean
  error: string | null
  onRetry: () => void
}

interface TooltipPayloadItem {
  dataKey?: string
  name?: string
  value?: number | null
  color?: string
  payload?: { timestamp?: string }
}

function MultiRegionTooltip({
  active,
  payload,
  unit,
  providerName,
}: {
  active?: boolean
  payload?: TooltipPayloadItem[]
  unit: string
  providerName: string
}) {
  if (!active || !payload || payload.length === 0) return null
  const timestamp = payload[0]?.payload?.timestamp ?? null

  return (
    <div className="rounded-lg border border-border-subtle bg-surface p-3 text-xs shadow-md">
      <p className="font-semibold text-ink-strong">
        {formatTimestamp(timestamp)}
      </p>
      <ul className="mt-1.5 space-y-1">
        {payload.map((item) => (
          <li
            key={item.dataKey}
            className="flex items-center justify-between gap-4"
          >
            <span className="inline-flex items-center gap-1.5 text-ink-secondary">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              {item.name}
            </span>
            <span className="font-semibold text-ink-strong tabular-nums">
              {item.value === null || item.value === undefined
                ? 'Missing'
                : `${item.value} ${unit}`}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 border-t border-border-muted pt-1.5 text-[11px] text-ink-subtle">
        {providerName}
      </p>
    </div>
  )
}

export function TrendComparisonChart({
  series,
  selectedRegionIds,
  isLoading,
  error,
  onRetry,
}: TrendComparisonChartProps) {
  const chartData = useMemo(() => {
    if (!series) return []

    // Downsample slightly for readability on 30d while preserving null gaps verbatim
    const step = series.range === '30d' ? 6 : series.range === '7d' ? 2 : 1
    return series.points
      .filter((_, idx) => idx % step === 0)
      .map((point) => {
        const row: Record<string, string | number | null> = {
          timestamp: point.timestamp,
          label: point.label,
        }
        for (const regionId of selectedRegionIds) {
          row[regionId] = point.values[regionId] ?? null
        }
        return row
      })
  }, [series, selectedRegionIds])

  const hasAnyValid = useMemo(() => {
    return chartData.some((row) =>
      selectedRegionIds.some((id) => typeof row[id] === 'number'),
    )
  }, [chartData, selectedRegionIds])

  return (
    <Panel
      title="Pollution Trend Analysis"
      subtitle={
        series
          ? `${series.metricLabel} (${series.unit}) across selected regional model points · ${getRangeLabel(series.range)}`
          : 'Loading hourly historical series from Open-Meteo / CAMS'
      }
    >
      <div className="mt-5 h-72 w-full sm:h-80">
        {isLoading && !series ? (
          <div className="flex h-full items-center justify-center rounded-xl bg-surface-muted text-xs text-ink-subtle">
            Loading historical pollutant data...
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
              onClick={onRetry}
              className="rounded-md bg-surface px-3 py-1 font-semibold hover:bg-canvas"
            >
              Retry
            </button>
          </div>
        ) : !series || !hasAnyValid ? (
          <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-border-input bg-surface-muted px-4 text-center text-xs text-ink-subtle">
            Historical data unavailable for the selected parameter and regions.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 10, right: 16, left: -8, bottom: 0 }}
            >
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
                minTickGap={26}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#7f8b81' }}
                tickLine={false}
                axisLine={false}
                width={52}
              />
              <Tooltip
                content={
                  <MultiRegionTooltip
                    unit={series.unit}
                    providerName={series.providerName}
                  />
                }
              />
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: 10 }} />
              {selectedRegionIds.map((regionId) => {
                const region = MONITORED_REGIONS.find((r) => r.id === regionId)
                return (
                  <Line
                    key={regionId}
                    type="monotone"
                    dataKey={regionId}
                    name={region?.shortName ?? regionId}
                    stroke={REGION_SERIES_COLORS[regionId] ?? '#315c4a'}
                    strokeWidth={2.2}
                    dot={false}
                    connectNulls={false}
                    isAnimationActive={false}
                  />
                )
              })}
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      <p className="mt-3 text-[11px] text-ink-subtle">
        {series
          ? `Source: ${series.providerName}${series.fromCache ? ' (cached)' : ''} · Disconnected lines indicate missing upstream data (never zero-filled).`
          : 'Waiting for historical response from Open-Meteo / CAMS.'}
      </p>
    </Panel>
  )
}
