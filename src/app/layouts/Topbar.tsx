import { Bell, LogIn, Menu, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { IconButton } from '@/components/ui/IconButton'
import { getUserInitials, useAuth } from '@/features/auth/useAuth'

interface TopbarProps {
  currentSectionLabel: string
  dataBadgeLabel: string
  dataBadgeTone: 'good' | 'moderate' | 'info'
  isMobileMenuOpen: boolean
  onOpenMobileMenu: () => void
}

export function Topbar({
  currentSectionLabel,
  dataBadgeLabel,
  dataBadgeTone,
  isMobileMenuOpen,
  onOpenMobileMenu,
}: TopbarProps) {
  const { user, profile, isLoading } = useAuth()
  const displayName =
    profile?.display_name || user?.email?.split('@')[0] || 'Account'
  const initials = getUserInitials(profile?.display_name, user?.email)

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border-subtle bg-surface px-4 sm:px-6 lg:h-[70px] lg:px-9">
      <div className="flex min-w-0 items-center gap-2.5">
        <IconButton
          label="Open navigation menu"
          aria-expanded={isMobileMenuOpen}
          aria-controls="mobile-sidebar"
          onClick={onOpenMobileMenu}
          className="lg:hidden"
        >
          <Menu size={20} aria-hidden="true" />
        </IconButton>

        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[13px] text-ink-subtle">
          <span className="hidden sm:inline">Workspace</span>
          <span aria-hidden="true" className="hidden sm:inline">
            /
          </span>
          <strong className="truncate font-semibold text-ink">
            {currentSectionLabel}
          </strong>
        </nav>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3.5">
        <Badge
          tone={dataBadgeTone}
          className="px-2.5 py-1 text-[11px] font-bold tracking-[0.06em] uppercase"
        >
          {dataBadgeLabel}
        </Badge>

        <IconButton label="Search">
          <Search size={18} aria-hidden="true" />
        </IconButton>

        <Link
          to="/alerts"
          aria-label="View alerts"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-muted hover:text-forest-600"
        >
          <Bell size={18} aria-hidden="true" />
        </Link>

        {!isLoading && user ? (
          <Link
            to="/settings"
            aria-label={`${displayName} account settings`}
            className="hidden rounded-full sm:block"
          >
            <Avatar initials={initials} label={displayName} />
          </Link>
        ) : (
          <Link
            to="/login"
            className="hidden items-center gap-1.5 rounded-lg border border-border-input bg-surface px-3 py-1.5 text-xs font-semibold text-forest-600 transition-colors hover:bg-sage-50 sm:inline-flex"
          >
            <LogIn size={14} aria-hidden="true" />
            Sign in
          </Link>
        )}
      </div>
    </header>
  )
}
