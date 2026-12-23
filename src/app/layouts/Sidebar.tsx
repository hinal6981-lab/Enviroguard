import { LogIn, LogOut, X } from 'lucide-react'
import { NavLink, useNavigate } from 'react-router-dom'
import { PRIMARY_NAV_ITEMS, SETTINGS_NAV_ITEM } from '@/app/layouts/navigation'
import { Avatar } from '@/components/ui/Avatar'
import { IconButton } from '@/components/ui/IconButton'
import { getUserInitials, useAuth } from '@/features/auth/useAuth'
import { cn } from '@/lib/cn'
import type { NavItem } from '@/types/enviroguard'

interface SidebarProps {
  isMobileOpen: boolean
  onCloseMobile: () => void
}

function SidebarNavLink({
  item,
  onNavigate,
}: {
  item: NavItem
  onNavigate?: () => void
}) {
  const Icon = item.icon

  return (
    <NavLink
      to={item.path}
      end={item.path === '/'}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] transition-colors',
          isActive
            ? 'bg-sage-50 font-semibold text-forest-600'
            : 'font-medium text-ink-muted hover:bg-surface-muted hover:text-forest-600',
        )
      }
    >
      <Icon size={18} strokeWidth={2} aria-hidden="true" className="shrink-0" />
      <span className="truncate">{item.label}</span>
      {typeof item.badgeCount === 'number' && (
        <span
          aria-label={`${item.badgeCount} alerts`}
          className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-status-danger-bg px-1.5 text-[11px] font-semibold text-status-danger-text"
        >
          {item.badgeCount}
        </span>
      )}
    </NavLink>
  )
}

function SidebarContent({
  onCloseMobile,
  showCloseButton = false,
}: {
  onCloseMobile?: () => void
  showCloseButton?: boolean
}) {
  const { user, profile, signOut, isLoading } = useAuth()
  const navigate = useNavigate()

  const displayName =
    profile?.display_name ||
    (user?.user_metadata?.display_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    'Account'

  const roleLabel = profile?.role === 'admin' ? 'Administrator' : 'Member'
  const initials = getUserInitials(profile?.display_name, user?.email)

  const handleSignOut = async () => {
    await signOut()
    onCloseMobile?.()
    navigate('/', { replace: true })
  }

  return (
    <div className="flex h-full flex-col bg-surface px-4 pt-6 pb-5">
      <div className="mb-9 flex items-center justify-between gap-2 px-1.5">
        <NavLink
          to="/"
          onClick={onCloseMobile}
          className="flex items-center gap-3 rounded-lg"
        >
          <img
            src="/assets/enviroguard-logo.png"
            alt=""
            aria-hidden="true"
            className="h-10 w-10 shrink-0 object-contain"
          />
          <div className="min-w-0">
            <p className="text-lg leading-tight font-bold tracking-tight text-ink-strong">
              EnviroGuard
            </p>
            <p className="mt-0.5 text-[10px] font-semibold tracking-[0.09em] text-ink-subtle uppercase">
              Environmental Intel
            </p>
          </div>
        </NavLink>

        {showCloseButton && onCloseMobile && (
          <IconButton label="Close navigation menu" onClick={onCloseMobile}>
            <X size={20} aria-hidden="true" />
          </IconButton>
        )}
      </div>

      <p className="mb-3 px-3 text-[11px] font-semibold tracking-[0.1em] text-ink-subtle uppercase">
        Workspace
      </p>

      <nav aria-label="Main navigation" className="flex flex-col gap-1">
        {PRIMARY_NAV_ITEMS.map((item) => (
          <SidebarNavLink
            key={item.id}
            item={item}
            onNavigate={onCloseMobile}
          />
        ))}
      </nav>

      <div className="mt-auto pt-6">
        <SidebarNavLink item={SETTINGS_NAV_ITEM} onNavigate={onCloseMobile} />

        <div className="mt-4 border-t border-border-muted pt-4">
          {isLoading ? (
            <div className="h-10 animate-pulse rounded-lg bg-surface-muted" />
          ) : user ? (
            <div className="flex items-center gap-2.5 px-1">
              <Avatar initials={initials} label={displayName} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-ink">
                  {displayName}
                </p>
                <p className="truncate text-[11px] text-ink-subtle">
                  {roleLabel}
                </p>
              </div>
              <IconButton label="Sign out" onClick={() => void handleSignOut()}>
                <LogOut size={16} aria-hidden="true" />
              </IconButton>
            </div>
          ) : (
            <NavLink
              to="/login"
              onClick={onCloseMobile}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-forest-600 px-3 py-2 text-xs font-semibold text-surface transition-colors hover:bg-forest-700"
            >
              <LogIn size={15} aria-hidden="true" />
              Sign in
            </NavLink>
          )}
        </div>
      </div>
    </div>
  )
}

export function Sidebar({ isMobileOpen, onCloseMobile }: SidebarProps) {
  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-border-subtle bg-surface lg:sticky lg:top-0 lg:block lg:h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile & tablet slide-over drawer */}
      {isMobileOpen && (
        <div
          id="mobile-sidebar"
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <button
            type="button"
            aria-label="Close navigation overlay"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-ink-strong/35 backdrop-blur-[1px]"
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] border-r border-border-subtle bg-surface shadow-xl">
            <SidebarContent
              onCloseMobile={onCloseMobile}
              showCloseButton
            />
          </aside>
        </div>
      )}
    </>
  )
}
