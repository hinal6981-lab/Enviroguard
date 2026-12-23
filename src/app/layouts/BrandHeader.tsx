import { Link } from 'react-router-dom'

export function BrandHeader() {
  return (
    <div
      className="border-b border-border-subtle px-4 py-3 sm:py-4"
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
    </div>
  )
}
