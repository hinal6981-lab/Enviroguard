import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { STATUS_TONE_STYLES } from '@/lib/statusStyles'
import type { StatusTone } from '@/types/enviroguard'

interface BadgeProps {
  children: ReactNode
  tone?: StatusTone
  className?: string
}

export function Badge({ children, tone = 'info', className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex w-fit items-center rounded-md px-2 py-1 text-[11px] font-semibold leading-none',
        STATUS_TONE_STYLES[tone].badge,
        className,
      )}
    >
      {children}
    </span>
  )
}
