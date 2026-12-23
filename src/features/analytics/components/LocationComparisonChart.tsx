import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Panel } from '@/components/ui/Panel'
import {
  extractLocationMetric,
  REGION_SERIES_COLORS,
} from '@/features/analytics/utils/analyticsUtils'
import { formatTimestamp } from '@/services/airQuality/aqiScale'
import type { LocationReading, TrendMetricKey } from '@/types/airQuality'

interface LocationComparisonChartProps {
  locations: LocationReading[]
  metric: TrendMetricKey
  metricLabel: string
  unit: string
  isLoading: boolean
}

interface BarTooltipPayloadItem {
  payload?: {
    name: string
    value: number | null
    timestamp: string | null
    providerName: string
  }
}

function ComparisonTooltip({
  active,
  payload,
  metricLabel,
  unit,
}: {
  active?: boolean
  payload?: BarTooltipPayloadItem[]
  metricLabel: string
  unit: string
}) {
  if (!active || !payload || payload.length === 0) return null
  const entry = payload[0]?.payload
  if (!entry) return null

  return (
    <div className="rounded-lg border border-border-subtle bg-surface p-3 text-xs shadow-md">
      <p className="font-semibold text-ink-strong">{entry.name}</p>
      <p className="mt-1 font-bold text-forest-600 tabular-nums">
        {entry.value === null
          ? `${metricLabel}: Data unavailable`
          : `${metricLabel}: ${entry.value} ${unit}`}
      </p>
      <p className="mt-1 text-[11px] text-ink-subtle">
        {formatTimestamp(entry.timestamp)} · {entry.providerName}
      </p>
    </div>
  )
}

export function LocationComparisonChart({
  locations,
  metric,
  metricLabel,
  unit,
  isLoading,
}: LocationComparisonChartProps) {
  const barData = locations.map((loc) => {
    const reading = extractLocationMetric(loc, metric)
    return {
      id: loc.id,
      shortName: loc.shortName,
      name: loc.name,
      value: reading.value,
      timestamp: loc.timestamp,
      providerName: loc.providerName,
    }
  })

  const validBars = barData.filter((d) => d.value !== null)
  const resolvedUnit =
    locations[0] ? extractLocationMetric(locations[0], metric).unit : unit

  return (
    <Panel
      title="Location Comparison"
      subtitle={`Current ${metricLabel} (${resolvedUnit}) across selected regional model reference points`}
    >
      <div className="mt-5 h-72 w-full sm:h-80">
        {isLoading && locations.length === 0 ? (
          <div className="flex h-full items-center justify-center rounded-xl bg-surface-muted text-xs text-ink-subtle">
            Loading regional comparison...
          </div>
        ) : validBars.length === 0 ? (
          <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-border-input bg-surface-muted px-4 text-center text-xs text-ink-subtle">
            Data unavailable for the selected regions.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={validBars}
              margin={{ top: 10, right: 12, left: -10, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#edf0ec"
                vertical={false}
              />
              <XAxis
                dataKey="shortName"
                tick={{ fontSize: 12, fill: '#58665b' }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#7f8b81' }}
                tickLine={false}
                axisLine={false}
                width={50}
              />
              <Tooltip
                content={
                  <ComparisonTooltip
                    metricLabel={metricLabel}
                    unit={resolvedUnit}
                  />
                }
              />
              <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={56} isAnimationActive={false}>
                {validBars.map((entry) => (
                  <Cell
                    key={entry.id}
                    fill={REGION_SERIES_COLORS[entry.id] ?? '#315c4a'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      <p className="mt-3 text-[11px] text-ink-subtle">
        All values come from the same provider and unit ({resolvedUnit}) — regional model reference points, not physical CPCB/GPCB stations.
      </p>
    </Panel>
  )
}
