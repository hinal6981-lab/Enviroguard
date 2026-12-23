import type { StatusTone } from '@/types/enviroguard'

interface ToneStyle {
  badge: string
  icon: string
  dot: string
}

export const STATUS_TONE_STYLES: Record<StatusTone, ToneStyle> = {
  good: {
    badge: 'bg-status-good-bg text-status-good-text',
    icon: 'bg-status-good-bg text-status-good-text',
    dot: 'bg-status-good-dot',
  },
  moderate: {
    badge: 'bg-status-moderate-bg text-status-moderate-text',
    icon: 'bg-status-moderate-bg text-status-moderate-text',
    dot: 'bg-status-moderate-dot',
  },
  danger: {
    badge: 'bg-status-danger-bg text-status-danger-text',
    icon: 'bg-status-danger-bg text-status-danger-text',
    dot: 'bg-status-danger-dot',
  },
  info: {
    badge: 'bg-status-info-bg text-status-info-text',
    icon: 'bg-status-info-bg text-status-info-text',
    dot: 'bg-status-info-dot',
  },
}
