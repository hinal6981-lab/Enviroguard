import { Factory } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Panel } from '@/components/ui/Panel'
import { classifyUsAqi } from '@/services/airQuality/aqiScale'
import type { LocationReading } from '@/types/airQuality'

interface MonitoredLocationsPanelProps {
  locations: LocationReading[]
  isLoading: boolean
}

export function MonitoredLocationsPanel({
  locations,
  isLoading,
}: MonitoredLocationsPanelProps) {
  return (
    <Panel
      title="Monitored Regions"
      subtitle="US AQI model reference points (not CPCB stations)"
      action={
        <Link
          to="/map"
          className="rounded-md px-2 py-1 text-xs font-semibold text-sage-600 transition-colors hover:bg-sage-50"
        >
          Open map
        </Link>
      }
    >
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
                    {classification.shortLabel} · Model ref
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
              </li>
            )
          })}
        </ul>
      )}
    </Panel>
  )
}
