import type { LucideIcon } from 'lucide-react'

export type StatusTone = 'good' | 'moderate' | 'danger' | 'info'

export interface NavItem {
  id: string
  label: string
  path: string
  icon: LucideIcon
  badgeCount?: number
}

export interface MetricItem {
  id: string
  title: string
  value: string
  unit?: string
  status: string
  detail: string
  icon: LucideIcon
  tone: StatusTone
}
