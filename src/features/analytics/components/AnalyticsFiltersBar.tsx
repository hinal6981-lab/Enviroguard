import { RefreshCw, RotateCcw, X } from 'lucide-react'
import { IndianCitySearchInput } from '@/components/ui/IndianCitySearchInput'
import { getRegionSeriesColor } from '@/features/analytics/utils/analyticsUtils'
import { cn } from '@/lib/cn'
import {
  HISTORY_RANGE_OPTIONS,
  TREND_METRIC_OPTIONS,
} from '@/services/airQuality/config'
import type { IndiaPlaceResult } from '@/services/geocoding/openMeteoGeocoding'
import type {
  HistoryRange,
  MonitoredRegionConfig,
  TrendMetricKey,
} from '@/types/airQuality'

interface AnalyticsFiltersBarProps {
  regions: MonitoredRegionConfig[]
  selectedRegionIds: string[]
  metric: TrendMetricKey
  range: HistoryRange
  isRefreshing: boolean
  isLoading: boolean
  hasCustomFilters: boolean
  onToggleRegion: (regionId: string) => void
  onAddLocation: (place: IndiaPlaceResult) => void
  onRemoveLocation: (regionId: string) => void
  onMetricChange: (metric: TrendMetricKey) => void
  onRangeChange: (range: HistoryRange) => void
  onClearFilters: () => void
  onRefresh: () => void
}

export function AnalyticsFiltersBar({
  regions,
  selectedRegionIds,
  metric,
  range,
  isRefreshing,
  isLoading,
  hasCustomFilters,
  onToggleRegion,
  onAddLocation,
  onRemoveLocation,
  onMetricChange,
  onRangeChange,
  onClearFilters,
  onRefresh,
}: AnalyticsFiltersBarProps) {
  return (
    <section
      aria-label="Analytics filters"
      className="rounded-xl border border-border-subtle bg-surface p-4 sm:p-5"
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-ink-muted">
              Locations:
            </span>
            {regions.map((region, idx) => {
              const isSelected = selectedRegionIds.includes(region.id)
              const isLastSelected = isSelected && selectedRegionIds.length === 1
              return (
                <span
                  key={region.id}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full border pl-3 pr-1.5 py-1 text-xs font-semibold transition-colors',
                    isSelected
                      ? 'border-forest-600/30 bg-sage-50 text-forest-700'
                      : 'border-border-input bg-surface text-ink-muted',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => onToggleRegion(region.id)}
                    disabled={isLastSelected}
                    aria-pressed={isSelected}
                    title={
                      isLastSelected
                        ? 'At least one location must remain selected'
                        : `Toggle ${region.name}`
                    }
                    className="inline-flex items-center gap-1.5 disabled:cursor-not-allowed"
                  >
                    <span
                      aria-hidden="true"
                      className={cn('h-2 w-2 rounded-full', !isSelected && 'opacity-35')}
                      style={{ backgroundColor: getRegionSeriesColor(region.id, idx) }}
                    />
                    {region.shortName}
                  </button>
                  {regions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onRemoveLocation(region.id)}
                      aria-label={`Remove ${region.shortName}`}
                      className="inline-flex h-4 w-4 items-center justify-center rounded-full text-ink-subtle transition-colors hover:bg-surface-muted hover:text-ink"
                    >
                      <X size={11} aria-hidden="true" />
                    </button>
                  )}
                </span>
              )
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <IndianCitySearchInput
              placeholder="Add Indian city to compare..."
              ariaLabel="Add Indian city to analytics comparison"
              onSelectPlace={onAddLocation}
            />

            {hasCustomFilters && (
              <button
                type="button"
                onClick={onClearFilters}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border-input bg-surface px-3 py-1.5 text-xs font-semibold text-ink-secondary transition-colors hover:bg-surface-muted"
              >
                <RotateCcw size={13} aria-hidden="true" />
                Clear filters
              </button>
            )}

            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading || isRefreshing}
              className="inline-flex items-center gap-1.5 rounded-lg bg-forest-600 px-3.5 py-1.5 text-xs font-semibold text-surface transition-colors hover:bg-forest-700 disabled:opacity-60"
            >
              <RefreshCw
                size={13}
                aria-hidden="true"
                className={cn(isRefreshing && 'animate-spin')}
              />
              {isRefreshing ? 'Refreshing...' : 'Refresh data'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-border-muted pt-3.5">
          <div className="flex items-center gap-2">
            <label
              htmlFor="analytics-metric-select"
              className="text-xs font-semibold text-ink-muted"
            >
              Parameter:
            </label>
            <select
              id="analytics-metric-select"
              value={metric}
              onChange={(event) =>
                onMetricChange(event.target.value as TrendMetricKey)
              }
              className="rounded-lg border border-border-input bg-canvas px-3 py-1.5 text-xs font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-forest-600"
            >
              {TREND_METRIC_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-ink-muted">Period:</span>
            <div
              className="inline-flex rounded-lg border border-border-input bg-canvas p-0.5"
              role="group"
              aria-label="Historical reporting period"
            >
              {HISTORY_RANGE_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => onRangeChange(option.value)}
                  aria-pressed={range === option.value}
                  className={cn(
                    'rounded-md px-3 py-1 text-xs font-semibold transition-colors',
                    range === option.value
                      ? 'bg-forest-600 text-surface'
                      : 'text-ink-muted hover:text-forest-600',
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <span className="text-[11px] text-ink-subtle sm:ml-auto">
            Source: Open-Meteo / CAMS · Hourly model archive supported up to 30 days
          </span>
        </div>
      </div>
    </section>
  )
}
