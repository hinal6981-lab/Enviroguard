import { useState } from 'react'
import { ChevronDown, ChevronUp, Gauge, Info, RotateCcw } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Panel } from '@/components/ui/Panel'
import {
  THRESHOLD_RULE_DEFINITIONS,
  validateThresholdLevels,
  type ThresholdConfigMap,
  type ThresholdLevels,
  type ThresholdParameterId,
} from '@/services/airQuality/alertRules'

interface ThresholdManagerPanelProps {
  thresholds: ThresholdConfigMap
  isSyncedWithAccount?: boolean
  isSyncing?: boolean
  onUpdateThreshold: (
    parameterId: ThresholdParameterId,
    levels: ThresholdLevels,
  ) => string | null
  onResetThresholds: () => void
}

function ThresholdRowEditor({
  parameterId,
  parameter,
  unit,
  referenceSource,
  unitConversionNote,
  defaults,
  current,
  isSyncedWithAccount,
  isSyncing,
  onSave,
}: {
  parameterId: ThresholdParameterId
  parameter: string
  unit: string
  referenceSource: string
  unitConversionNote?: string
  defaults: ThresholdLevels
  current: ThresholdLevels
  isSyncedWithAccount: boolean
  isSyncing: boolean
  onSave: (id: ThresholdParameterId, levels: ThresholdLevels) => string | null
}) {
  const [draft, setDraft] = useState<ThresholdLevels>(current)
  const [error, setError] = useState<string | null>(null)
  const [savedMsg, setSavedMsg] = useState<string | null>(null)

  const isCustom =
    current.low !== defaults.low ||
    current.moderate !== defaults.moderate ||
    current.high !== defaults.high ||
    current.critical !== defaults.critical

  const hasChanges =
    draft.low !== current.low ||
    draft.moderate !== current.moderate ||
    draft.high !== current.high ||
    draft.critical !== current.critical

  const handleFieldChange = (field: keyof ThresholdLevels, rawValue: string) => {
    setError(null)
    setSavedMsg(null)
    const num = Number(rawValue)
    setDraft((prev) => ({ ...prev, [field]: num }))
  }

  const handleSave = () => {
    const validationError = validateThresholdLevels(draft)
    if (validationError) {
      setError(validationError)
      setSavedMsg(null)
      return
    }
    const saveError = onSave(parameterId, draft)
    if (saveError) {
      setError(saveError)
      setSavedMsg(null)
      return
    }
    setError(null)
    setSavedMsg(isSyncedWithAccount ? 'Saved to account' : 'Saved locally')
  }

  return (
    <div className="rounded-xl border border-border-muted bg-canvas p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-bold text-ink-strong">{parameter}</p>
            <span className="text-xs text-ink-subtle">({unit})</span>
            {isCustom ? (
              <Badge tone="moderate">Custom Threshold</Badge>
            ) : (
              <Badge tone="good">Reference Default</Badge>
            )}
          </div>
          <p className="mt-0.5 text-[11px] text-ink-subtle">
            Reference: {referenceSource}
            {unitConversionNote ? ` · ${unitConversionNote}` : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={!hasChanges || isSyncing}
          className="rounded-lg bg-forest-600 px-3 py-1.5 text-xs font-semibold text-surface transition-colors hover:bg-forest-700 disabled:cursor-not-allowed disabled:opacity-45"
        >
          Apply
        </button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {(['low', 'moderate', 'high', 'critical'] as const).map((level) => (
          <div key={level}>
            <label
              htmlFor={`th-${parameterId}-${level}`}
              className="mb-1 block text-[11px] font-semibold capitalize text-ink-muted"
            >
              {level} ({unit})
            </label>
            <input
              id={`th-${parameterId}-${level}`}
              type="number"
              min="1"
              step="any"
              disabled={isSyncing}
              value={Number.isNaN(draft[level]) ? '' : draft[level]}
              onChange={(event) => handleFieldChange(level, event.target.value)}
              className="w-full rounded-lg border border-border-input bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink tabular-nums focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-forest-600 disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>
        ))}
      </div>

      {error && (
        <p role="alert" className="mt-2 text-xs font-medium text-status-danger-text">
          {error}
        </p>
      )}
      {savedMsg && !error && (
        <p className="mt-2 text-xs font-medium text-status-good-text">
          {savedMsg} — applied to model-based alerts{isSyncedWithAccount ? ' across your signed-in devices.' : ' in this browser.'}
        </p>
      )}
    </div>
  )
}

export function ThresholdManagerPanel({
  thresholds,
  isSyncedWithAccount = false,
  isSyncing = false,
  onUpdateThreshold,
  onResetThresholds,
}: ThresholdManagerPanelProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [resetVersion, setResetVersion] = useState(0)

  const handleReset = () => {
    onResetThresholds()
    setResetVersion((v) => v + 1)
  }

  return (
    <Panel
      title="Application Alert Thresholds"
      subtitle={
        isSyncedWithAccount
          ? 'Synced to your EnviroGuard account via Supabase (separate from official government AQI standards)'
          : 'Stored locally in this browser — sign in to sync thresholds across devices'
      }
      action={
        <div className="flex flex-wrap items-center gap-2">
          {isOpen && (
            <button
              type="button"
              disabled={isSyncing}
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border-input bg-surface px-3 py-1.5 text-xs font-semibold text-ink-secondary transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RotateCcw size={13} aria-hidden="true" />
              Reset defaults
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            aria-expanded={isOpen}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-input bg-surface px-3 py-1.5 text-xs font-semibold text-forest-600 transition-colors hover:bg-sage-50"
          >
            <Gauge size={14} aria-hidden="true" />
            {isOpen ? 'Hide thresholds' : 'Configure thresholds'}
            {isOpen ? (
              <ChevronUp size={14} aria-hidden="true" />
            ) : (
              <ChevronDown size={14} aria-hidden="true" />
            )}
          </button>
        </div>
      }
    >
      {isOpen ? (
        <div className="mt-4 space-y-3">
          <div className="flex items-start gap-2 rounded-lg border border-status-info-dot/25 bg-status-info-bg/60 px-3.5 py-2.5 text-xs text-status-info-text">
            <Info size={14} aria-hidden="true" className="mt-0.5 shrink-0" />
            <p>
              {isSyncedWithAccount
                ? 'Custom thresholds are saved to your EnviroGuard account in Supabase (protected by Row Level Security) and are not official government standards.'
                : 'Custom thresholds are stored locally in this browser and are not official government standards. Sign in to sync them across devices.'}{' '}
              Values must follow{' '}
              <strong>0 &lt; Low &lt; Moderate &lt; High &lt; Critical</strong>.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {THRESHOLD_RULE_DEFINITIONS.map((rule) => (
              <ThresholdRowEditor
                key={`${rule.id}-${resetVersion}`}
                parameterId={rule.id}
                parameter={rule.parameter}
                unit={rule.unit}
                referenceSource={rule.referenceSource}
                unitConversionNote={rule.unitConversionNote}
                defaults={rule.defaults}
                current={thresholds[rule.id] ?? rule.defaults}
                isSyncedWithAccount={isSyncedWithAccount}
                isSyncing={isSyncing}
                onSave={onUpdateThreshold}
              />
            ))}
          </div>
        </div>
      ) : (
        <p className="mt-3 text-xs text-ink-subtle">
          Click <strong>Configure thresholds</strong> to inspect or customize local alert breakpoints for US AQI, PM2.5, PM10, NO2, SO2, CO, and O3.
        </p>
      )}
    </Panel>
  )
}
