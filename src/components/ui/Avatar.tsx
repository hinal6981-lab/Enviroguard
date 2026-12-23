import { cn } from '@/lib/cn'

interface AvatarProps {
  initials: string
  label?: string
  className?: string
}

export function Avatar({ initials, label, className }: AvatarProps) {
  return (
    <div
      className={cn(
        'grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sage-100 text-xs font-bold text-forest-600',
        className,
      )}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {initials}
    </div>
  )
}
