import { Menu } from 'lucide-react'
import { Link } from 'react-router-dom'
import { IconButton } from '@/components/ui/IconButton'

interface BrandHeaderProps {
  isMenuOpen: boolean
  onToggleMenu: () => void
}

export function BrandHeader({ isMenuOpen, onToggleMenu }: BrandHeaderProps) {
  return (
    <header className="sticky top-0 z-40 flex h-14 items-center border-b border-border-subtle bg-surface px-3 sm:px-5">
      <div className="flex min-w-0 items-center gap-2.5">
        <IconButton
          label="Toggle navigation menu"
          aria-expanded={isMenuOpen}
          aria-controls="mobile-sidebar"
          onClick={onToggleMenu}
        >
          <Menu size={20} aria-hidden="true" />
        </IconButton>

        <Link
          to="/"
          className="flex min-w-0 items-center gap-2.5 rounded-lg px-1 py-0.5"
        >
          <img
            src="/assets/enviroguard-logo.png"
            alt="EnviroGuard logo"
            className="h-8 w-8 shrink-0 object-contain"
          />
          <span className="truncate text-lg leading-none font-bold tracking-tight text-ink-strong sm:text-xl">
            EnviroGuard
          </span>
        </Link>
      </div>
    </header>
  )
}
