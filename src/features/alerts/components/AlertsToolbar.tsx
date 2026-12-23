import { RotateCcw, Search } from 'lucide-react'
import { cn } from '@/lib/cn'

export type AlertFilter =
  | 'all'
  | 'critical'
  | 'high'
  | 'moderate'
  | 'low'
  | 'unread'
  | 'read'

export type AlertSort = 'severity' | 'newest'

interface AlertsToolbarProps {
  filter: AlertFilter
  searchQuery: string
  sortBy: AlertSort
  hasDismissed: boolean
  dismissedCount: number
  isSyncing?: boolean
  onFilterChange: (filter: AlertFilter) => void
  onSearchChange: (query: string) => void
  onSortChange: (sort: AlertSort) => void
  onRestoreDismissed: () => void
}

const FILTER_OPTIONS: Array<{ value: AlertFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'critical', label: 'Critical' },
  { value: 'high', label: 'High' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'low', label: 'Low' },
  { value: 'unread', label: 'Unread' },
  { value: 'read', label: 'Read' },
]

export function AlertsToolbar({
  filter,
  searchQuery,
  sortBy,
  hasDismissed,
  dismissedCount,
  isSyncing = false,
  onFilterChange,
  onSearchChange,
  onSortChange,
  onRestoreDismissed,
}: AlertsToolbarProps) {
  return (
    <div className="space-y-3 border-b border-border-muted pb-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          className="flex flex-wrap gap-1.5"
          role="group"
          aria-label="Filter alerts"
        >
          {FILTER_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => onFilterChange(option.value)}
              aria-pressed={filter === option.value}
              className={cn(
                'rounded-full px-3 py-1 text-xs font-semibold transition-colors',
                filter === option.value
                  ? 'bg-forest-600 text-surface'
                  : 'bg-surface-muted text-ink-muted hover:bg-sage-50 hover:text-forest-600',
              )}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1 sm:flex-initial">
            <Search
              size={14}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-subtle"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Search location or pollutant..."
              aria-label="Search alerts by location or pollutant"
              className="w-full rounded-lg border border-border-input bg-canvas py-1.5 pr-3 pl-8 text-xs text-ink placeholder:text-ink-subtle focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-forest-600"
            />
          </div>

          <select
            aria-label="Sort alerts"
            value={sortBy}
            onChange={(event) => onSortChange(event.target.value as AlertSort)}
            className="rounded-lg border border-border-input bg-canvas px-2.5 py-1.5 text-xs font-medium text-ink-secondary focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-forest-600"
          >
            <option value="severity">Sort: Severity</option>
            <option value="newest">Sort: Newest</option>
          </select>

          {hasDismissed && (
            <button
              type="button"
              disabled={isSyncing}
              onClick={onRestoreDismissed}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border-input bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink-secondary transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RotateCcw size={13} aria-hidden="true" />
              Restore dismissed ({dismissedCount})
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
