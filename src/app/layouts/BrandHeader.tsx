import { Menu } from 'lucide-react'
import { Link } from 'react-router-dom'
import { IconButton } from '@/components/ui/IconButton'

interface BrandHeaderProps {
  isMobileMenuOpen?: boolean
  onOpenMobileMenu?: () => void
}

export function BrandHeader({
  isMobileMenuOpen = false,
  onOpenMobileMenu,
}: BrandHeaderProps) {
  return (
    <header
      className="relative border-b border-border-subtle px-12 py-3 sm:py-4 lg:px-4"
      style={{
        background:
          'radial-gradient(ellipse at 50% 0%, color-mix(in srgb, var(--color-forest-600) 14%, transparent) 0%, var(--color-sage-50) 48%, var(--color-surface) 100%)',
      }}
    >
      <Link
        to="/"
        className="mx-auto flex w-fit items-center justify-center gap-2.5 rounded-xl px-3 py-0.5 text-center sm:gap-3"
      >
        <img
          src="/assets/enviroguard-logo.png"
          alt="EnviroGuard logo"
          className="h-8 w-8 shrink-0 object-contain sm:h-10 sm:w-10"
        />
        <span className="text-2xl leading-none font-bold tracking-tight text-ink-strong sm:text-3xl">
          EnviroGuard
        </span>
      </Link>

      {onOpenMobileMenu && (
        <div className="absolute top-1/2 right-3 -translate-y-1/2 lg:hidden">
          <IconButton
            label="Open navigation menu"
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-sidebar"
            onClick={onOpenMobileMenu}
          >
            <Menu size={20} aria-hidden="true" />
          </IconButton>
        </div>
      )}
    </header>
  )
}
