import { useState } from 'react'
import { Download, FileText, Info } from 'lucide-react'
import { Panel } from '@/components/ui/Panel'
import {
  buildAnalyticsCsv,
  downloadCsvFile,
  getRangeLabel,
} from '@/features/analytics/utils/analyticsUtils'
import { MONITORED_REGIONS } from '@/services/airQuality/config'
import type {
  LocationReading,
  MultiRegionHistorySeries,
} from '@/types/airQuality'

interface ReportExportPanelProps {
  series: MultiRegionHistorySeries | null
  locations: LocationReading[]
  selectedRegionIds: string[]
}

export function ReportExportPanel({
  series,
  locations,
  selectedRegionIds,
}: ReportExportPanelProps) {
  const [exportScope, setExportScope] = useState<string>('selected')
  const [exportNotice, setExportNotice] = useState<string | null>(null)

  const targetRegionIds =
    exportScope === 'selected' ? selectedRegionIds : [exportScope]

  const canExport =
    Boolean(series) &&
    series!.points.length > 0 &&
    targetRegionIds.length > 0 &&
    locations.length > 0

  const handleDownloadCsv = () => {
    if (!series || !canExport) return

    const csv = buildAnalyticsCsv({
      series,
      locations,
      selectedRegionIds: targetRegionIds,
    })
    const scopeSlug = exportScope === 'selected' ? 'india-regions' : exportScope
    const filename = `enviroguard-${scopeSlug}-${series.metric}-${series.range}.csv`

    downloadCsvFile(filename, csv)
    setExportNotice(
      `Downloaded ${filename} (${series.points.length} hourly rows, missing values left blank).`,
    )
  }

  return (
    <Panel
      title="Reports & Export"
      subtitle="Download retrieved historical readings as CSV with full source metadata"
      action={<FileText size={18} aria-hidden="true" className="text-sage-400" />}
    >
      <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label
              htmlFor="report-scope"
              className="mb-1.5 block text-xs font-semibold text-ink-muted"
            >
              Location Scope
            </label>
            <select
              id="report-scope"
              value={exportScope}
              onChange={(event) => {
                setExportScope(event.target.value)
                setExportNotice(null)
              }}
              className="rounded-lg border border-border-input bg-canvas px-3 py-2 text-xs font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-forest-600"
            >
              <option value="selected">
                Currently Selected ({selectedRegionIds.length} region
                {selectedRegionIds.length === 1 ? '' : 's'})
              </option>
              {MONITORED_REGIONS.map((region) => (
                <option key={region.id} value={region.id}>
                  {region.name}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-lg border border-border-muted bg-canvas px-3 py-2 text-xs text-ink-secondary">
            <span className="font-semibold text-ink">Active window:</span>{' '}
            {series
              ? `${series.metricLabel} (${series.unit}) · ${getRangeLabel(series.range)}`
              : 'Waiting for dataset'}
          </div>
        </div>

        <button
          type="button"
          onClick={handleDownloadCsv}
          disabled={!canExport}
          className="inline-flex w-fit items-center gap-2 rounded-lg bg-forest-600 px-4 py-2 text-xs font-semibold text-surface transition-colors hover:bg-forest-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Download size={14} aria-hidden="true" />
          Download CSV Report
        </button>
      </div>

      <div className="mt-4 space-y-2 text-[11px] text-ink-subtle">
        <p className="inline-flex items-start gap-1.5">
          <Info size={13} aria-hidden="true" className="mt-0.5 shrink-0" />
          <span>
            Exported CSV files include provider metadata, coordinates, units,
            timestamps in IST, and an explicit notice stating that Open-Meteo /
            CAMS modeled estimates are not physical CPCB/GPCB station
            observations. Missing values remain blank (never zero-filled).
          </span>
        </p>
        <p>
          <strong>PDF export note:</strong> PDF generation is not bundled yet to
          avoid adding heavy libraries prematurely; if you&apos;d like PDF reports,
          we can evaluate a dedicated library (or browser print stylesheet) in a
          separate step.
        </p>
        {exportNotice && (
          <p className="rounded-lg border border-status-good-dot/30 bg-status-good-bg px-3 py-2 font-medium text-status-good-text">
            {exportNotice}
          </p>
        )}
      </div>
    </Panel>
  )
}
