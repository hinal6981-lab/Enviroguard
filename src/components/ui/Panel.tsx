import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

interface PanelProps {
  id?: string
  title?: string
  subtitle?: string
  action?: ReactNode
  children: ReactNode
  className?: string
}

export function Panel({
  id,
  title,
  subtitle,
  action,
  children,
  className,
}: PanelProps) {
  return (
    <section
      id={id}
      className={cn(
        'min-w-0 rounded-xl border border-border-subtle bg-surface p-5',
        className,
      )}
    >
      {(title || subtitle || action) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            {title && (
              <h3 className="text-sm font-semibold text-ink">{title}</h3>
            )}
            {subtitle && (
              <p className="mt-1 text-xs text-ink-subtle">{subtitle}</p>
            )}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}
