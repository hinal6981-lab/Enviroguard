import { Factory, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { IndianCitySearchInput } from '@/components/ui/IndianCitySearchInput'
import { Panel } from '@/components/ui/Panel'
import { classifyUsAqi } from '@/services/airQuality/aqiScale'
import type { IndiaPlaceResult } from '@/services/geocoding/openMeteoGeocoding'
import type { LocationReading } from '@/types/airQuality'

interface MonitoredLocationsPanelProps {
  locations: LocationReading[]
  isLoading: boolean
  isSyncedWithAccount?: boolean
  isLoadingSync?: boolean
  syncError?: string | null
  onAddLocation: (place: IndiaPlaceResult) => void
  onRemoveLocation: (id: string) => void
}

export function MonitoredLocationsPanel({
  locations,
  isLoading,
  isSyncedWithAccount = false,
  isLoadingSync = false,
  syncError = null,
  onAddLocation,
  onRemoveLocation,
}: MonitoredLocationsPanelProps) {
  return (
    <Panel
      title="Tracked Locations"
      subtitle={
        isSyncedWithAccount
          ? 'Saved to your EnviroGuard account across devices'
          : 'Modeled US AQI estimates — add any Indian city or town'
      }
      action={
        <Link
          to="/map"
          className="rounded-md px-2 py-1 text-xs font-semibold text-sage-600 transition-colors hover:bg-sage-50"
        >
          Open map
        </Link>
      }
    >
      <div className="mt-3 space-y-2">
        <IndianCitySearchInput
          placeholder="Add any Indian city..."
          ariaLabel="Add any Indian city to dashboard"
          onSelectPlace={onAddLocation}
        />

        {!isSyncedWithAccount && (
          <p className="text-[11px] text-ink-subtle">
            <Link
              to="/login"
              className="font-semibold text-forest-600 hover:underline"
            >
              Sign in
            </Link>{' '}
            to save your tracked locations to your account across devices.
          </p>
        )}

        {syncError && (
          <p role="alert" className="text-[11px] font-medium text-status-danger-text">
            {syncError}
          </p>
        )}
      </div>

      {isLoading && locations.length === 0 ? (
        <div className="mt-4 space-y-3">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-12 animate-pulse rounded-lg bg-surface-muted"
            />
          ))}
        </div>
      ) : locations.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-border-input bg-surface-muted p-4 text-xs text-ink-subtle">
          No regional readings available right now.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-border-muted">
          {locations.map((location) => {
            const classification = classifyUsAqi(location.aqi)
            return (
              <li
                key={location.id}
                className="flex items-center gap-3 py-3.5 first:pt-2 last:pb-1"
              >
                <div
                  aria-hidden="true"
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-surface-muted text-sage-400"
                >
                  <Factory size={17} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-ink">
                    {location.name}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-subtle">
                    {classification.shortLabel} · Model estimate
                  </p>
                </div>

                <div className="text-right tabular-nums">
                  <p className="text-sm leading-tight font-bold text-ink-strong">
                    {location.aqi ?? 'N/A'}
                  </p>
                  <p className="text-[11px] text-ink-subtle">US AQI</p>
                </div>

                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: classification.markerColor }}
                />

                {locations.length > 1 && (
                  <button
                    type="button"
                    disabled={isLoadingSync}
                    onClick={() => onRemoveLocation(location.id)}
                    aria-label={`Remove ${location.shortName}`}
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink-subtle transition-colors hover:bg-surface-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </Panel>
  )
}
