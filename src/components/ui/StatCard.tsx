import type { LucideIcon } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { cn } from '@/lib/cn'
import { STATUS_TONE_STYLES } from '@/lib/statusStyles'
import type { StatusTone } from '@/types/enviroguard'

interface StatCardProps {
  label: string
  value: string
  unit?: string
  detail: string
  badgeLabel?: string
  icon: LucideIcon
  tone: StatusTone
}

export function StatCard({
  label,
  value,
  unit,
  detail,
  badgeLabel,
  icon: Icon,
  tone,
}: StatCardProps) {
  return (
    <article className="min-w-0 rounded-xl border border-border-subtle bg-surface p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-ink-muted">
        <span className="truncate">{label}</span>
        <div
          aria-hidden="true"
          className={cn(
            'grid h-9 w-9 shrink-0 place-items-center rounded-lg',
            STATUS_TONE_STYLES[tone].icon,
          )}
        >
          <Icon size={18} />
        </div>
      </div>

      <p className="mt-4 mb-2.5 text-3xl leading-none font-bold tracking-tight text-ink-strong tabular-nums">
        {value}
        {unit && (
          <span className="ml-1 text-xs font-medium tracking-normal text-ink-subtle">
            {unit}
          </span>
        )}
      </p>

      <div className="flex flex-col gap-2 text-xs text-ink-subtle">
        {badgeLabel && <Badge tone={tone}>{badgeLabel}</Badge>}
        <span>{detail}</span>
      </div>
    </article>
  )
}
