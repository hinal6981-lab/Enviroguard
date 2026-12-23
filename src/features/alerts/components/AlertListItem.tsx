import { AlertTriangle, Check, Eye, MailOpen, X } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { cn } from '@/lib/cn'
import { STATUS_TONE_STYLES } from '@/lib/statusStyles'
import type { GeneratedAlert } from '@/services/airQuality/alertRules'
import { formatTimestamp } from '@/services/airQuality/aqiScale'

interface AlertListItemProps {
  alert: GeneratedAlert
  isRead: boolean
  isSyncing?: boolean
  onViewDetails: (alert: GeneratedAlert) => void
  onToggleRead: (alert: GeneratedAlert) => void
  onDismiss: (alert: GeneratedAlert) => void
}

export function AlertListItem({
  alert,
  isRead,
  isSyncing = false,
  onViewDetails,
  onToggleRead,
  onDismiss,
}: AlertListItemProps) {
  return (
    <li
      className={cn(
        'flex flex-col gap-3 py-4 first:pt-3 last:pb-1 transition-opacity sm:flex-row sm:items-start',
        isRead && 'opacity-80',
      )}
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
          {!isRead && (
            <span
              aria-label="Unread"
              className="h-2 w-2 rounded-full bg-forest-600"
            />
          )}
          <p className={cn('text-sm text-ink-strong', isRead ? 'font-medium' : 'font-bold')}>
            {alert.title}
          </p>
          <Badge tone={alert.tone}>{alert.severity}</Badge>
          <Badge
            tone={alert.classification === 'station-observed' ? 'good' : 'info'}
          >
            {alert.classificationLabel}
          </Badge>
          {alert.isCustomThreshold && (
            <Badge tone="moderate">Custom Threshold</Badge>
          )}
        </div>

        <dl className="mt-2 grid grid-cols-1 gap-x-5 gap-y-1 text-xs text-ink-secondary sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="inline font-semibold text-ink-subtle">Location: </dt>
            <dd className="inline font-medium text-ink">{alert.locationName}</dd>
          </div>
          <div>
            <dt className="inline font-semibold text-ink-subtle">Parameter: </dt>
            <dd className="inline font-medium text-ink">{alert.parameter}</dd>
          </div>
          <div>
            <dt className="inline font-semibold text-ink-subtle">Reading: </dt>
            <dd className="inline font-semibold text-ink tabular-nums">
              {alert.readingValue} {alert.readingUnit}
            </dd>
          </div>
          <div>
            <dt className="inline font-semibold text-ink-subtle">Source: </dt>
            <dd className="inline">{alert.sourceName}</dd>
          </div>
        </dl>

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-subtle">
          <span>Threshold: {alert.thresholdLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{formatTimestamp(alert.timestamp)}</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0 sm:flex-col sm:items-end">
        <button
          type="button"
          onClick={() => onViewDetails(alert)}
          className="inline-flex items-center gap-1 rounded-lg border border-border-input bg-surface px-2.5 py-1 text-xs font-semibold text-ink-secondary transition-colors hover:bg-surface-muted"
        >
          <Eye size={13} aria-hidden="true" />
          Details
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={isSyncing}
            onClick={() => onToggleRead(alert)}
            aria-label={isRead ? 'Mark alert as unread' : 'Mark alert as read'}
            className="inline-flex items-center gap-1 rounded-lg border border-border-input bg-surface px-2.5 py-1 text-xs font-medium text-ink-muted transition-colors hover:bg-sage-50 hover:text-forest-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isRead ? (
              <>
                <MailOpen size={13} aria-hidden="true" />
                Unread
              </>
            ) : (
              <>
                <Check size={13} aria-hidden="true" />
                Mark read
              </>
            )}
          </button>

          <button
            type="button"
            disabled={isSyncing}
            onClick={() => onDismiss(alert)}
            aria-label="Dismiss alert"
            className="inline-flex items-center justify-center rounded-lg border border-border-input bg-surface p-1 text-ink-muted transition-colors hover:bg-status-danger-bg hover:text-status-danger-text disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      </div>
    </li>
  )
}
