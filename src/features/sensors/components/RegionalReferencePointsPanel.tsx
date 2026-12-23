import { MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/Badge'
import { Panel } from '@/components/ui/Panel'
import { formatTimestamp } from '@/services/airQuality/aqiScale'
import { MONITORED_REGIONS } from '@/services/airQuality/config'
import type { AirQualitySnapshot } from '@/types/airQuality'

interface RegionalReferencePointsPanelProps {
  snapshot: AirQualitySnapshot | null
  isLoading: boolean
}

export function RegionalReferencePointsPanel({
  snapshot,
  isLoading,
}: RegionalReferencePointsPanelProps) {
  return (
    <Panel
      title="Default Regional Model Reference Points"
      subtitle="These four default coordinates are atmospheric model query points — NOT physical CPCB/GPCB monitoring stations. Search any Indian city on the Pollution Map."
      action={
        <Link
          to="/map"
          className="rounded-md px-2.5 py-1 text-xs font-semibold text-sage-600 transition-colors hover:bg-sage-50"
        >
          View on Map
        </Link>
      }
    >
      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        {MONITORED_REGIONS.map((region) => {
          const liveLocation = snapshot?.locations.find((l) => l.id === region.id)

          return (
            <article
              key={region.id}
              className="rounded-xl border border-border-muted bg-canvas p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div
                    aria-hidden="true"
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-sage-100 text-forest-600"
                  >
                    <MapPin size={17} />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink-strong">
                      {region.name}
                    </p>
                    <p className="text-xs text-ink-subtle">{region.zoneType}</p>
                  </div>
                </div>
                <Badge tone="info" className="shrink-0">
                  Model Reference
                </Badge>
              </div>

              <dl className="mt-3 grid grid-cols-1 gap-y-1.5 text-xs sm:grid-cols-2">
                <div>
                  <dt className="text-ink-subtle">Reference Coordinates</dt>
                  <dd className="font-medium text-ink tabular-nums">
                    {region.latitude.toFixed(4)}° N, {region.longitude.toFixed(4)}° E
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-subtle">Data Source</dt>
                  <dd className="font-medium text-ink">
                    {liveLocation?.providerName ?? 'Open-Meteo / CAMS Model'}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-subtle">Latest Model Timestamp</dt>
                  <dd className="font-medium text-ink tabular-nums">
                    {isLoading && !snapshot
                      ? 'Loading...'
                      : liveLocation?.timestamp
                        ? formatTimestamp(liveLocation.timestamp)
                        : 'Data unavailable'}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-subtle">Hardware Status</dt>
                  <dd className="font-medium text-ink-muted">
                    Not a physical sensor
                  </dd>
                </div>
              </dl>
            </article>
          )
        })}
      </div>
    </Panel>
  )
}
