import { useEffect } from 'react'
import { AlertTriangle, Check, MailOpen, X } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { IconButton } from '@/components/ui/IconButton'
import { cn } from '@/lib/cn'
import { STATUS_TONE_STYLES } from '@/lib/statusStyles'
import type { GeneratedAlert } from '@/services/airQuality/alertRules'
import { formatTimestamp } from '@/services/airQuality/aqiScale'

interface AlertDetailModalProps {
  alert: GeneratedAlert | null
  isRead: boolean
  isSyncing?: boolean
  onClose: () => void
  onToggleRead: (alert: GeneratedAlert) => void
  onDismiss: (alert: GeneratedAlert) => void
}

export function AlertDetailModal({
  alert,
  isRead,
  isSyncing = false,
  onClose,
  onToggleRead,
  onDismiss,
}: AlertDetailModalProps) {
  useEffect(() => {
    if (!alert) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [alert, onClose])

  if (!alert) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="alert-detail-title"
    >
      <button
        type="button"
        aria-label="Close alert details overlay"
        onClick={onClose}
        className="fixed inset-0 bg-ink-strong/40 backdrop-blur-[1px]"
      />

      <div className="relative z-10 w-full max-w-lg rounded-2xl border border-border-subtle bg-surface p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              aria-hidden="true"
              className={cn(
                'grid h-10 w-10 shrink-0 place-items-center rounded-xl',
                STATUS_TONE_STYLES[alert.tone].icon,
              )}
            >
              <AlertTriangle size={20} />
            </div>
            <div>
              <h2
                id="alert-detail-title"
                className="text-base font-bold text-ink-strong"
              >
                {alert.title}
              </h2>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <Badge tone={alert.tone}>{alert.severity}</Badge>
                <Badge
                  tone={
                    alert.classification === 'station-observed' ? 'good' : 'info'
                  }
                >
                  {alert.classificationLabel}
                </Badge>
                {alert.isCustomThreshold && (
                  <Badge tone="moderate">Custom Threshold</Badge>
                )}
              </div>
            </div>
          </div>

          <IconButton label="Close alert details" onClick={onClose}>
            <X size={18} aria-hidden="true" />
          </IconButton>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-ink-secondary">
          {alert.detail}
        </p>

        <dl className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-border-muted bg-canvas p-4 text-xs sm:grid-cols-2">
          <div>
            <dt className="font-semibold text-ink-subtle">Location</dt>
            <dd className="mt-0.5 font-semibold text-ink">{alert.locationName}</dd>
          </div>
          <div>
            <dt className="font-semibold text-ink-subtle">Parameter</dt>
            <dd className="mt-0.5 font-semibold text-ink">{alert.parameter}</dd>
          </div>
          <div>
            <dt className="font-semibold text-ink-subtle">Retrieved Reading</dt>
            <dd className="mt-0.5 font-bold text-ink-strong tabular-nums">
              {alert.readingValue} {alert.readingUnit}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-ink-subtle">Timestamp</dt>
            <dd className="mt-0.5 font-medium text-ink tabular-nums">
              {formatTimestamp(alert.timestamp)}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="font-semibold text-ink-subtle">Threshold Used</dt>
            <dd className="mt-0.5 text-ink">{alert.thresholdLabel}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="font-semibold text-ink-subtle">Data Source</dt>
            <dd className="mt-0.5 text-ink">
              {alert.sourceName} (regional model reference point — not a verified physical station)
            </dd>
          </div>
        </dl>

        <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            disabled={isSyncing}
            onClick={() => onToggleRead(alert)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-input bg-surface px-3.5 py-2 text-xs font-semibold text-ink-secondary transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isRead ? (
              <>
                <MailOpen size={14} aria-hidden="true" />
                Mark as unread
              </>
            ) : (
              <>
                <Check size={14} aria-hidden="true" />
                Mark as read
              </>
            )}
          </button>

          <button
            type="button"
            disabled={isSyncing}
            onClick={() => {
              onDismiss(alert)
              onClose()
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-status-danger-bg px-3.5 py-2 text-xs font-semibold text-status-danger-text transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X size={14} aria-hidden="true" />
            Dismiss alert
          </button>
        </div>
      </div>
    </div>
  )
}
