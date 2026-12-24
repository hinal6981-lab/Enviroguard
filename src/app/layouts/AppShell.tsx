import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { BrandHeader } from '@/app/layouts/BrandHeader'
import { ROUTE_TITLES } from '@/app/layouts/navigation'
import { Sidebar } from '@/app/layouts/Sidebar'
import { Topbar } from '@/app/layouts/Topbar'

const LIVE_MODEL_ROUTES = new Set(['/', '/map', '/analytics', '/alerts'])

function getRouteBadge(pathname: string): {
  label: string
  tone: 'good' | 'moderate' | 'info'
  footerText: string
} {
  if (LIVE_MODEL_ROUTES.has(pathname)) {
    return {
      label: 'Open-Meteo Model',
      tone: 'info',
      footerText:
        'Air-quality values and model-based alerts come from Open-Meteo / CAMS regional model estimates (not physical CPCB stations).',
    }
  }

  if (pathname === '/sensors') {
    return {
      label: 'Station Feed Pending',
      tone: 'info',
      footerText:
        'Official physical CPCB/GPCB monitoring-station integration is scheduled for Phase 6 via a secure server-side proxy.',
    }
  }

  return {
    label: 'Account Settings',
    tone: 'good',
    footerText:
      'Profile, workspace preferences, alert states, and custom thresholds are protected by Supabase Auth & Row Level Security.',
  }
}

export function AppShell() {
  const { pathname } = useLocation()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(true)

  const handleToggleMenu = () => {
    if (window.matchMedia('(min-width: 1024px)').matches) {
      setIsDesktopSidebarOpen((prev) => !prev)
    } else {
      setIsMobileMenuOpen((prev) => !prev)
    }
  }

  const currentSectionLabel = ROUTE_TITLES[pathname] ?? 'Not Found'
  const routeMeta = getRouteBadge(pathname)

  useEffect(() => {
    document.title = `${currentSectionLabel} — EnviroGuard`
    window.scrollTo({ top: 0 })
  }, [currentSectionLabel, pathname])

  useEffect(() => {
    if (!isMobileMenuOpen) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMobileMenuOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isMobileMenuOpen])

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <BrandHeader
        isMenuOpen={isMobileMenuOpen || isDesktopSidebarOpen}
        onToggleMenu={handleToggleMenu}
      />

      <div className="flex min-h-0 flex-1">
        <Sidebar
          isDesktopOpen={isDesktopSidebarOpen}
          isMobileOpen={isMobileMenuOpen}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar currentSectionLabel={currentSectionLabel} />

          <main className="mx-auto flex w-full max-w-[1500px] flex-1 flex-col px-4 py-6 sm:px-6 lg:px-9 lg:py-8">
            <div className="flex-1">
              <Outlet />
            </div>

            <footer className="mt-8 flex flex-col gap-1.5 border-t border-border-muted pt-4 text-xs text-ink-subtle sm:flex-row sm:items-center sm:justify-between">
              <span>EnviroGuard · Environmental Monitoring Platform</span>
              <span>{routeMeta.footerText}</span>
            </footer>
          </main>
        </div>
      </div>
    </div>
  )
}
