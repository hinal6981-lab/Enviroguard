import { useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Panel } from '@/components/ui/Panel'
import { AlertDetailModal } from '@/features/alerts/components/AlertDetailModal'
import { AlertListItem } from '@/features/alerts/components/AlertListItem'
import { AlertsSummaryCards } from '@/features/alerts/components/AlertsSummaryCards'
import {
  AlertsToolbar,
  type AlertFilter,
  type AlertSort,
} from '@/features/alerts/components/AlertsToolbar'
import { ThresholdManagerPanel } from '@/features/alerts/components/ThresholdManagerPanel'
import { useAlertPreferences } from '@/features/alerts/hooks/useAlertPreferences'
import { useAirQualitySnapshot } from '@/hooks/useAirQuality'
import { cn } from '@/lib/cn'
import {
  generateAlertsFromSnapshot,
  type GeneratedAlert,
} from '@/services/airQuality/alertRules'
import { formatTimestamp } from '@/services/airQuality/aqiScale'

export function AlertsPage() {
  const { data, isLoading, isRefreshing, error, refresh } =
    useAirQualitySnapshot()
  const {
    readIds,
    dismissedIds,
    thresholds,
    isSyncedWithAccount,
    isLoadingSync,
    syncError,
    markAsRead,
    markAsUnread,
    dismissAlert,
    restoreDismissed,
    updateParameterThreshold,
    resetThresholds,
  } = useAlertPreferences()

  const [filter, setFilter] = useState<AlertFilter>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<AlertSort>('severity')
  const [selectedAlert, setSelectedAlert] = useState<GeneratedAlert | null>(null)

  const allAlerts = useMemo(
    () => generateAlertsFromSnapshot(data, thresholds),
    [data, thresholds],
  )

  const activeAlerts = useMemo(
    () => allAlerts.filter((alert) => !dismissedIds.includes(alert.id)),
    [allAlerts, dismissedIds],
  )

  const dismissedActiveCount = allAlerts.length - activeAlerts.length

  const filteredAlerts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    const matching = activeAlerts.filter((alert) => {
      const isRead = readIds.includes(alert.id)

      if (filter === 'critical' && alert.severity !== 'Critical') return false
      if (filter === 'high' && alert.severity !== 'High') return false
      if (filter === 'moderate' && alert.severity !== 'Moderate') return false
      if (filter === 'low' && alert.severity !== 'Low') return false
      if (filter === 'read' && !isRead) return false
      if (filter === 'unread' && isRead) return false

      if (query) {
        const hay = `${alert.locationName} ${alert.parameter} ${alert.title}`.toLowerCase()
        if (!hay.includes(query)) return false
      }

      return true
    })

    return [...matching].sort((a, b) => {
      if (sortBy === 'newest') {
        if (a.timestamp !== b.timestamp) {
          return b.timestamp.localeCompare(a.timestamp)
        }
        return b.severityRank - a.severityRank
      }
      if (a.severityRank !== b.severityRank) {
        return b.severityRank - a.severityRank
      }
      return b.readingValue - a.readingValue
    })
  }, [activeAlerts, filter, readIds, searchQuery, sortBy])

  const criticalHighCount = activeAlerts.filter(
    (a) => a.severity === 'Critical' || a.severity === 'High',
  ).length
  const unreadCount = activeAlerts.filter(
    (a) => !readIds.includes(a.id),
  ).length
  const stationObservedCount = activeAlerts.filter(
    (a) => a.classification === 'station-observed',
  ).length

  const handleToggleRead = (alert: GeneratedAlert) => {
    if (readIds.includes(alert.id)) {
      markAsUnread(alert)
    } else {
      markAsRead(alert)
    }
  }

  const handleViewDetails = (alert: GeneratedAlert) => {
    setSelectedAlert(alert)
    if (!readIds.includes(alert.id)) {
      markAsRead(alert)
    }
  }

  const hasFiltersActive = filter !== 'all' || searchQuery.trim().length > 0

  return (
    <div className="space-y-5 lg:space-y-6">
      <PageHeader
        eyebrow="Alert Management"
        title="Alerts"
        description="Manage model-based threshold alerts generated from valid retrieved environmental readings."
        action={
          <button
            type="button"
            onClick={refresh}
            disabled={isLoading || isRefreshing}
            className="inline-flex items-center gap-2 rounded-lg border border-border-input bg-surface px-3.5 py-2 text-xs font-semibold text-ink-secondary transition-colors hover:bg-surface-muted disabled:opacity-60"
          >
            <RefreshCw
              size={14}
              aria-hidden="true"
              className={cn(isRefreshing && 'animate-spin')}
            />
            {isRefreshing ? 'Refreshing...' : 'Refresh'}
          </button>
        }
      />

      <AlertsSummaryCards
        hasData={data !== null}
        activeCount={activeAlerts.length}
        criticalHighCount={criticalHighCount}
        unreadCount={unreadCount}
        stationObservedCount={stationObservedCount}
      />

      {syncError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-status-warning-dot/30 bg-status-warning-bg px-4 py-3 text-xs text-status-warning-text"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <AlertCircle size={16} aria-hidden="true" />
            {syncError}
          </span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-status-danger-dot/30 bg-status-danger-bg px-4 py-3 text-xs text-status-danger-text"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <AlertCircle size={16} aria-hidden="true" />
            {error}
          </span>
          <button
            type="button"
            onClick={refresh}
            className="rounded-md bg-surface px-3 py-1 font-semibold hover:bg-canvas"
          >
            Retry
          </button>
        </div>
      )}

      <Panel
        title="Threshold Alerts Feed"
        subtitle={
          data?.latestMeasurementAt
            ? `Evaluated against Open-Meteo / CAMS readings updated ${formatTimestamp(data.latestMeasurementAt)}`
            : 'No current readings retrieved yet'
        }
      >
        <div className="mt-4">
          <AlertsToolbar
            filter={filter}
            searchQuery={searchQuery}
            sortBy={sortBy}
            hasDismissed={dismissedActiveCount > 0}
            dismissedCount={dismissedActiveCount}
            isSyncing={isLoadingSync}
            onFilterChange={setFilter}
            onSearchChange={setSearchQuery}
            onSortChange={setSortBy}
            onRestoreDismissed={restoreDismissed}
          />
        </div>

        {isLoading && !data ? (
          <div className="mt-4 space-y-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-20 animate-pulse rounded-lg bg-surface-muted"
              />
            ))}
          </div>
        ) : !data ? (
          <p className="mt-4 rounded-xl border border-dashed border-border-input bg-surface-muted p-8 text-center text-xs text-ink-subtle">
            No readings are currently available. Alerts are never generated when upstream data is missing or unavailable.
          </p>
        ) : activeAlerts.length === 0 ? (
          <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-border-input bg-surface-muted px-6 py-10 text-center">
            <CheckCircle2
              size={24}
              aria-hidden="true"
              className="text-status-good-text"
            />
            <p className="mt-3 text-sm font-semibold text-ink-strong">
              {dismissedActiveCount > 0
                ? 'All active alerts have been dismissed'
                : 'No alerts currently detected'}
            </p>
            <p className="mt-1 max-w-md text-xs text-ink-subtle">
              {dismissedActiveCount > 0
                ? 'Use "Restore dismissed" above to view previously dismissed alerts again.'
                : 'All available readings across Vapi, Ankleshwar, Vatva, and Vadodara are currently below your active alert thresholds.'}
            </p>
          </div>
        ) : filteredAlerts.length === 0 ? (
          <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-border-input bg-surface-muted px-6 py-10 text-center">
            <p className="text-sm font-semibold text-ink-strong">
              No alerts match the selected filter
            </p>
            <p className="mt-1 text-xs text-ink-subtle">
              Try clearing your search query or switching to &ldquo;All&rdquo;.
            </p>
            {hasFiltersActive && (
              <button
                type="button"
                onClick={() => {
                  setFilter('all')
                  setSearchQuery('')
                }}
                className="mt-3 rounded-lg border border-border-input bg-surface px-3.5 py-1.5 text-xs font-semibold text-forest-600 hover:bg-sage-50"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-border-muted">
            {filteredAlerts.map((alert) => (
              <AlertListItem
                key={alert.id}
                alert={alert}
                isRead={readIds.includes(alert.id)}
                isSyncing={isLoadingSync}
                onViewDetails={handleViewDetails}
                onToggleRead={handleToggleRead}
                onDismiss={dismissAlert}
              />
            ))}
          </ul>
        )}
      </Panel>

      <ThresholdManagerPanel
        thresholds={thresholds}
        isSyncedWithAccount={isSyncedWithAccount}
        isSyncing={isLoadingSync}
        onUpdateThreshold={updateParameterThreshold}
        onResetThresholds={resetThresholds}
      />

      <AlertDetailModal
        alert={selectedAlert}
        isRead={selectedAlert ? readIds.includes(selectedAlert.id) : false}
        isSyncing={isLoadingSync}
        onClose={() => setSelectedAlert(null)}
        onToggleRead={handleToggleRead}
        onDismiss={dismissAlert}
      />
    </div>
  )
}
