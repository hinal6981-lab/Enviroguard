import { AlertTriangle, BellRing, Radio, ShieldAlert } from 'lucide-react'
import { StatCard } from '@/components/ui/StatCard'

interface AlertsSummaryCardsProps {
  hasData: boolean
  activeCount: number
  criticalHighCount: number
  unreadCount: number
  stationObservedCount: number
}

export function AlertsSummaryCards({
  hasData,
  activeCount,
  criticalHighCount,
  unreadCount,
  stationObservedCount,
}: AlertsSummaryCardsProps) {
  return (
    <section
      aria-label="Alert summary metrics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <StatCard
        label="Active Model-based Alerts"
        value={hasData ? String(activeCount) : '—'}
        badgeLabel={hasData ? 'Open-Meteo / CAMS' : 'Waiting'}
        detail="Non-dismissed threshold breaches"
        icon={BellRing}
        tone={activeCount > 0 ? 'info' : 'good'}
      />
      <StatCard
        label="Critical & High"
        value={hasData ? String(criticalHighCount) : '—'}
        badgeLabel={criticalHighCount > 0 ? 'Attention' : 'Clear'}
        detail="Highest severity active alerts"
        icon={ShieldAlert}
        tone={criticalHighCount > 0 ? 'danger' : 'good'}
      />
      <StatCard
        label="Unread Alerts"
        value={hasData ? String(unreadCount) : '—'}
        badgeLabel="Local State"
        detail="Read/unread stored in this browser"
        icon={AlertTriangle}
        tone={unreadCount > 0 ? 'moderate' : 'good'}
      />
      <StatCard
        label="Station-observed Alerts"
        value={hasData ? String(stationObservedCount) : '—'}
        badgeLabel="Phase 6 Pending"
        detail="CPCB/GPCB station feed not connected"
        icon={Radio}
        tone="info"
      />
    </section>
  )
}
