import { Panel } from '@/components/ui/Panel'
import {
  getRangeLabel,
  REGION_SERIES_COLORS,
  type RegionVariationStats,
} from '@/features/analytics/utils/analyticsUtils'
import type { HistoryRange } from '@/types/airQuality'

interface PollutantVariationPanelProps {
  stats: RegionVariationStats[]
  metricLabel: string
  unit: string
  range: HistoryRange
  isLoading: boolean
}

export function PollutantVariationPanel({
  stats,
  metricLabel,
  unit,
  range,
  isLoading,
}: PollutantVariationPanelProps) {
  return (
    <Panel
      title="Hourly Variation Summary"
      subtitle={`Minimum, mean, maximum, and sample coverage for ${metricLabel} (${unit}) over ${getRangeLabel(range)}`}
    >
      {isLoading && stats.length === 0 ? (
        <div className="mt-4 h-36 animate-pulse rounded-xl bg-surface-muted" />
      ) : stats.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-border-input bg-surface-muted p-6 text-center text-xs text-ink-subtle">
          Historical variation data unavailable for this selection.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border-subtle text-[11px] font-semibold tracking-wide text-ink-subtle uppercase">
                <th className="px-3 py-2.5">Region (Model Ref)</th>
                <th className="px-3 py-2.5 text-right">Min</th>
                <th className="px-3 py-2.5 text-right">Mean</th>
                <th className="px-3 py-2.5 text-right">Max</th>
                <th className="px-3 py-2.5 text-right">Period Change</th>
                <th className="px-3 py-2.5 text-right">Valid / Missing</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-muted">
              {stats.map((row) => (
                <tr key={row.regionId} className="hover:bg-surface-muted/60">
                  <td className="px-3 py-3 font-semibold text-ink">
                    <span className="inline-flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 rounded-full"
                        style={{
                          backgroundColor:
                            REGION_SERIES_COLORS[row.regionId] ?? '#315c4a',
                        }}
                      />
                      {row.regionName}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right text-ink-secondary tabular-nums">
                    {row.min !== null ? `${row.min} ${unit}` : 'N/A'}
                  </td>
                  <td className="px-3 py-3 text-right font-semibold text-ink-strong tabular-nums">
                    {row.mean !== null ? `${row.mean} ${unit}` : 'N/A'}
                  </td>
                  <td className="px-3 py-3 text-right text-ink-secondary tabular-nums">
                    {row.max !== null ? `${row.max} ${unit}` : 'N/A'}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {row.change === null ? (
                      <span className="text-ink-subtle">N/A</span>
                    ) : (
                      <span className="font-semibold text-ink">
                        {row.change > 0 ? '+' : ''}
                        {row.change} {unit}
                        {row.changePct !== null && (
                          <span className="ml-1 font-normal text-ink-subtle">
                            ({row.changePct > 0 ? '+' : ''}
                            {row.changePct}%)
                          </span>
                        )}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-3 text-right text-ink-subtle tabular-nums">
                    {row.validCount} /{' '}
                    <span
                      className={
                        row.missingCount > 0
                          ? 'font-semibold text-status-moderate-text'
                          : ''
                      }
                    >
                      {row.missingCount}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  )
}
