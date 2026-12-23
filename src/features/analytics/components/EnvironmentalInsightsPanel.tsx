import { AlertCircle, ArrowDownRight, ArrowUpRight, Info, TrendingUp } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Panel } from '@/components/ui/Panel'
import type { FactualInsight } from '@/features/analytics/utils/analyticsUtils'
import type { StatusTone } from '@/types/enviroguard'

interface EnvironmentalInsightsPanelProps {
  insights: FactualInsight[]
}

const INSIGHT_META: Record<
  FactualInsight['category'],
  { icon: typeof TrendingUp; tone: StatusTone }
> = {
  Peak: { icon: ArrowUpRight, tone: 'moderate' },
  Lowest: { icon: ArrowDownRight, tone: 'good' },
  Trend: { icon: TrendingUp, tone: 'info' },
  'Data Quality': { icon: AlertCircle, tone: 'info' },
}

export function EnvironmentalInsightsPanel({
  insights,
}: EnvironmentalInsightsPanelProps) {
  return (
    <Panel
      title="Factual Environmental Insights"
      subtitle="Computed directly from retrieved Open-Meteo / CAMS readings — no predictions or AI claims"
    >
      {insights.length === 0 ? (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-dashed border-border-input bg-surface-muted p-4 text-xs text-ink-subtle">
          <Info size={16} aria-hidden="true" className="shrink-0" />
          <span>Insufficient data to generate factual insights right now.</span>
        </div>
      ) : (
        <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {insights.map((insight) => {
            const meta = INSIGHT_META[insight.category]
            const Icon = meta.icon
            return (
              <li
                key={insight.id}
                className="flex flex-col gap-2 rounded-xl border border-border-muted bg-canvas p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-strong">
                    <Icon size={15} aria-hidden="true" className="text-forest-600" />
                    {insight.title}
                  </span>
                  <Badge tone={meta.tone}>{insight.category}</Badge>
                </div>
                <p className="text-xs leading-relaxed text-ink-secondary">
                  {insight.description}
                </p>
                <p className="mt-auto text-[11px] text-ink-subtle">
                  Basis: {insight.basis}
                </p>
              </li>
            )
          })}
        </ul>
      )}
    </Panel>
  )
}
