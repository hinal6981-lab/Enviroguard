import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/Badge'
import { Panel } from '@/components/ui/Panel'
import { cn } from '@/lib/cn'
import { STATUS_TONE_STYLES } from '@/lib/statusStyles'
import type { GeneratedAlert } from '@/services/airQuality/alertRules'
import { formatTimestamp } from '@/services/airQuality/aqiScale'

interface RecentAlertsPanelProps {
  alerts: GeneratedAlert[]
  isLoading: boolean
  hasData: boolean
}

export function RecentAlertsPanel({
  alerts,
  isLoading,
  hasData,
}: RecentAlertsPanelProps) {
  const previewAlerts = alerts.slice(0, 4)

  return (
    <Panel
      id="alerts"
      title="Recent Alerts"
      subtitle="Model-based threshold alerts derived from retrieved Open-Meteo / CAMS readings"
      action={
        <Link
          to="/alerts"
          className="rounded-md px-2 py-1 text-xs font-semibold text-sage-600 transition-colors hover:bg-sage-50"
        >
          Manage alerts
        </Link>
      }
    >
      {isLoading && !hasData ? (
        <div className="mt-4 space-y-3">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="h-14 animate-pulse rounded-lg bg-surface-muted"
            />
          ))}
        </div>
      ) : !hasData ? (
        <p className="mt-4 rounded-lg border border-dashed border-border-input bg-surface-muted p-4 text-xs text-ink-subtle">
          No current readings available — alerts are generated only from valid retrieved data.
        </p>
      ) : previewAlerts.length === 0 ? (
        <div className="mt-4 flex items-center gap-2.5 rounded-lg border border-border-muted bg-canvas p-4 text-xs text-status-good-text">
          <CheckCircle2 size={17} aria-hidden="true" className="shrink-0" />
          <span>
            No active threshold alerts for the latest retrieved readings across all 4 regional reference points.
          </span>
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-border-muted">
          {previewAlerts.map((alert) => (
            <li
              key={alert.id}
              className="flex flex-wrap items-start gap-3 py-3.5 first:pt-2 last:pb-1 sm:flex-nowrap"
            >
              <div
                aria-hidden="true"
                className={cn(
                  'grid h-9 w-9 shrink-0 place-items-center rounded-lg',
                  STATUS_TONE_STYLES[alert.tone].icon,
                )}
              >
                <AlertTriangle size={17} />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[13px] font-semibold text-ink">
                    {alert.title}
                  </p>
                  <Badge tone={alert.tone}>{alert.severity}</Badge>
                  <Badge tone="info">{alert.classificationLabel}</Badge>
                </div>
                <p className="mt-1 text-xs text-ink-subtle">
                  {alert.locationName} · {alert.readingValue} {alert.readingUnit} (threshold{' '}
                  {alert.thresholdLabel}) · {alert.sourceName}
                </p>
              </div>

              <span className="ml-12 text-xs text-ink-subtle tabular-nums sm:ml-0 sm:shrink-0">
                {formatTimestamp(alert.timestamp)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
