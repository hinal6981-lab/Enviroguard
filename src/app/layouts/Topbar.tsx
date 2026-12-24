import { useState } from 'react'
import { Search } from 'lucide-react'
import { GlobalLocationSearchModal } from '@/app/layouts/GlobalLocationSearchModal'

interface TopbarProps {
  currentSectionLabel: string
}

export function Topbar({ currentSectionLabel }: TopbarProps) {
  const [isSearchOpen, setIsSearchOpen] = useState(false)

  return (
    <>
      <div className="flex h-11 items-center justify-between gap-3 border-b border-border-subtle bg-surface/85 px-4 sm:px-6 lg:h-12 lg:px-9">
        <nav
          aria-label="Breadcrumb"
          className="flex min-w-0 items-center gap-2 text-[13px] text-ink-subtle"
        >
          <span className="hidden sm:inline">Workspace</span>
          <span aria-hidden="true" className="hidden sm:inline">
            /
          </span>
          <strong className="truncate font-semibold text-ink">
            {currentSectionLabel}
          </strong>
        </nav>

        <button
          type="button"
          onClick={() => setIsSearchOpen(true)}
          aria-label="Search Indian cities and monitoring stations"
          className="inline-flex items-center gap-2 rounded-lg border border-border-input bg-canvas px-2.5 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:bg-surface-muted hover:text-forest-600"
        >
          <Search size={14} aria-hidden="true" />
          <span className="hidden sm:inline">Search locations...</span>
        </button>
      </div>

      <GlobalLocationSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
      />
    </>
  )
}
