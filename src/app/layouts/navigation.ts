import {
  Bell,
  LayoutDashboard,
  Map,
  Radio,
  Settings,
  TrendingUp,
} from 'lucide-react'
import type { NavItem } from '@/types/enviroguard'

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    path: '/',
    icon: LayoutDashboard,
  },
  {
    id: 'map',
    label: 'Pollution Map',
    path: '/map',
    icon: Map,
  },
  {
    id: 'analytics',
    label: 'Analytics',
    path: '/analytics',
    icon: TrendingUp,
  },
  {
    id: 'alerts',
    label: 'Alerts',
    path: '/alerts',
    icon: Bell,
  },
  {
    id: 'sensors',
    label: 'Sensor Management',
    path: '/sensors',
    icon: Radio,
  },
]

export const SETTINGS_NAV_ITEM: NavItem = {
  id: 'settings',
  label: 'Settings',
  path: '/settings',
  icon: Settings,
}

export const ALL_NAV_ITEMS: NavItem[] = [
  ...PRIMARY_NAV_ITEMS,
  SETTINGS_NAV_ITEM,
]

export const ROUTE_TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/map': 'Pollution Map',
  '/analytics': 'Analytics',
  '/alerts': 'Alerts',
  '/sensors': 'Sensor Management',
  '/settings': 'Settings',
  '/login': 'Sign In',
  '/register': 'Create Account',
  '/reset-password': 'Reset Password',
}
