import { useState } from 'react'
import { MapPin, Radio, RefreshCw } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { PageHeader } from '@/components/ui/PageHeader'
import { Panel } from '@/components/ui/Panel'
import { useOfficialStations } from '@/hooks/useOfficialStations'
import { cn } from '@/lib/cn'
import {
  triggerStationSync,
  type OfficialStationProvider,
} from '@/services/airQuality/officialStationsService'
import { INDIA_STATES_AND_UTS } from '@/services/geocoding/indiaRegions'

export function SensorsPage() {
  const [selectedState, setSelectedState] = useState<string>('all')
  const officialState = useOfficialStations(selectedState)

  const [syncingProvider, setSyncingProvider] =
    useState<OfficialStationProvider | null>(null)
  const [syncFeedback, setSyncFeedback] = useState<{
    ok: boolean
    message: string
  } | null>(null)

  const handleSync = async (provider: OfficialStationProvider) => {
    setSyncingProvider(provider)
    setSyncFeedback(null)
    const result = await triggerStationSync(provider, {
      state: selectedState === 'all' ? undefined : selectedState,
    })
    setSyncingProvider(null)
    setSyncFeedback({ ok: result.ok, message: result.message })
    if (result.ok) {
      officialState.refresh()
    }
  }

  return (
    <div className="space-y-5 lg:space-y-6">
      <PageHeader
        eyebrow="India-Wide Monitoring Infrastructure"
        title="Sensor Management"
        description="View verified government-operated monitoring stations across Indian States and Union Territories."
        action={
          <Badge
            tone={officialState.stations.length > 0 ? 'good' : 'info'}
            className="px-3 py-1.5 text-xs"
          >
            {officialState.stations.length > 0
              ? `${officialState.stations.length} Official Station(s) Synced`
              : 'Edge Function Proxies Ready'}
          </Badge>
        }
      />

      <Panel
        title="Verified Official Monitoring Stations"
        subtitle="Persisted in public.monitoring_stations (server-side service_role ingestion only)"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter official stations by State or Union Territory"
              value={selectedState}
              onChange={(event) => setSelectedState(event.target.value)}
              className="rounded-lg border border-border-input bg-canvas px-2.5 py-1.5 text-xs font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-forest-600"
            >
              <option value="all">All India (States &amp; UTs)</option>
              {INDIA_STATES_AND_UTS.map((stateName) => (
                <option key={stateName} value={stateName}>
                  {stateName}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => void handleSync('cpcb')}
              disabled={syncingProvider !== null}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border-input bg-surface px-3 py-1.5 text-xs font-semibold text-ink-secondary transition-colors hover:bg-surface-muted disabled:opacity-60"
            >
              <RefreshCw
                size={13}
                aria-hidden="true"
                className={cn(syncingProvider === 'cpcb' && 'animate-spin')}
              />
              Sync CPCB
            </button>
            <button
              type="button"
              onClick={() => void handleSync('openaq')}
              disabled={syncingProvider !== null}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border-input bg-surface px-3 py-1.5 text-xs font-semibold text-ink-secondary transition-colors hover:bg-surface-muted disabled:opacity-60"
            >
              <RefreshCw
                size={13}
                aria-hidden="true"
                className={cn(syncingProvider === 'openaq' && 'animate-spin')}
              />
              Sync OpenAQ v3
            </button>
          </div>
        }
      >
        {syncFeedback && (
          <p
            role="status"
            className={cn(
              'mt-4 rounded-lg border px-3.5 py-2.5 text-xs font-medium',
              syncFeedback.ok
                ? 'border-status-good-dot/30 bg-status-good-bg text-status-good-text'
                : 'border-status-moderate-dot/30 bg-status-moderate-bg text-status-moderate-text',
            )}
          >
            {syncFeedback.message}
          </p>
        )}

        {officialState.isLoading ? (
          <div className="mt-4 h-28 animate-pulse rounded-xl bg-surface-muted" />
        ) : officialState.error ? (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-status-danger-dot/30 bg-status-danger-bg p-4 text-xs text-status-danger-text"
          >
            {officialState.error}
          </p>
        ) : officialState.stations.length === 0 ? (
          <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-border-input bg-surface-muted px-6 py-10 text-center">
            <div
              aria-hidden="true"
              className="grid h-11 w-11 place-items-center rounded-xl bg-sage-100 text-forest-600"
            >
              <Radio size={20} />
            </div>
            <p className="mt-3 text-sm font-semibold text-ink-strong">
              No verified official stations synced yet
              {selectedState !== 'all' ? ` for ${selectedState}` : ''}
            </p>
            <p className="mt-1 max-w-xl text-xs text-ink-subtle">
              Secure Supabase Edge Function proxies (
              <code>sync-cpcb-stations</code> and{' '}
              <code>sync-openaq-stations</code>) support all Indian States &amp;
              Union Territories. Once deployed with server-side secrets (
              <code>DATA_GOV_IN_API_KEY</code> and <code>OPENAQ_API_KEY</code>),
              verified station metadata and coordinates will populate this table.
            </p>
          </div>
        ) : (
          <>
            <div className="mt-4 space-y-3 md:hidden">
              {officialState.stations.map((station) => (
                <article
                  key={station.id}
                  className="rounded-xl border border-border-muted bg-canvas p-3.5 text-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-ink">{station.name}</p>
                      <p className="mt-0.5 text-[11px] text-ink-subtle">
                        {station.stationCode || station.externalStationId}
                      </p>
                    </div>
                    <Badge tone="good">{station.providerLabel}</Badge>
                  </div>

                  <p className="mt-2 font-medium text-ink">
                    {station.city}, {station.state}
                  </p>
                  <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-ink-subtle tabular-nums">
                    <MapPin size={11} aria-hidden="true" />
                    {station.latitude.toFixed(4)}° N,{' '}
                    {station.longitude.toFixed(4)}° E
                  </p>

                  <p className="mt-2 text-ink-secondary">
                    {station.measurements.length === 0
                      ? 'No readings'
                      : station.measurements
                          .slice(0, 4)
                          .map(
                            (m) =>
                              `${m.pollutant.replace('_', '.').toUpperCase()}: ${m.value ?? 'N/A'} ${m.unit}`,
                          )
                          .join(' · ')}
                  </p>
                </article>
              ))}
            </div>

            <div className="mt-4 hidden overflow-x-auto md:block">
              <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-border-subtle text-[11px] font-semibold tracking-wide text-ink-subtle uppercase">
                    <th className="px-3 py-3">Station</th>
                    <th className="px-3 py-3">City / State / Coords</th>
                    <th className="px-3 py-3">Provider</th>
                    <th className="px-3 py-3">Latest Observations</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-muted">
                  {officialState.stations.map((station) => (
                    <tr key={station.id} className="hover:bg-surface-muted/60">
                      <td className="px-3 py-3.5">
                        <p className="font-semibold text-ink">{station.name}</p>
                        <p className="mt-0.5 text-[11px] text-ink-subtle">
                          {station.stationCode || station.externalStationId}
                        </p>
                      </td>
                      <td className="px-3 py-3.5">
                        <p className="font-medium text-ink">
                          {station.city}, {station.state}
                        </p>
                        <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-ink-subtle tabular-nums">
                          <MapPin size={11} aria-hidden="true" />
                          {station.latitude.toFixed(4)}° N,{' '}
                          {station.longitude.toFixed(4)}° E
                        </p>
                      </td>
                      <td className="px-3 py-3.5">
                        <Badge tone="good">{station.providerLabel}</Badge>
                      </td>
                      <td className="px-3 py-3.5 text-ink-secondary">
                        {station.measurements.length === 0
                          ? 'No readings'
                          : station.measurements
                              .slice(0, 4)
                              .map(
                                (m) =>
                                  `${m.pollutant.replace('_', '.').toUpperCase()}: ${m.value ?? 'N/A'} ${m.unit}`,
                              )
                              .join(' · ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Panel>
    </div>
  )
}
