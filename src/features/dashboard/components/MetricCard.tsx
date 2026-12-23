import { Badge } from '@/components/ui/Badge'
import { cn } from '@/lib/cn'
import { STATUS_TONE_STYLES } from '@/lib/statusStyles'
import type { MetricItem } from '@/types/enviroguard'

interface MetricCardProps {
  metric: MetricItem
}

export function MetricCard({ metric }: MetricCardProps) {
  const Icon = metric.icon

  return (
    <article className="min-w-0 rounded-xl border border-border-subtle bg-surface p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-ink-muted">
        <span className="truncate">{metric.title}</span>
        <div
          aria-hidden="true"
          className={cn(
            'grid h-9 w-9 shrink-0 place-items-center rounded-lg',
            STATUS_TONE_STYLES[metric.tone].icon,
          )}
        >
          <Icon size={18} />
        </div>
      </div>

      <p
        className={cn(
          'mt-4 mb-3 leading-none font-bold tracking-tight tabular-nums',
          metric.value === 'Not available' || metric.value === 'Data unavailable'
            ? 'text-xl text-ink-muted'
            : 'text-3xl text-ink-strong',
        )}
      >
        {metric.value}
        {metric.unit && (
          <span className="ml-1 text-xs font-medium tracking-normal text-ink-subtle">
            {metric.unit}
          </span>
        )}
      </p>

      <div className="flex flex-col gap-2 text-xs text-ink-subtle">
        <Badge tone={metric.tone}>{metric.status}</Badge>
        <span>{metric.detail}</span>
      </div>
    </article>
  )
}
