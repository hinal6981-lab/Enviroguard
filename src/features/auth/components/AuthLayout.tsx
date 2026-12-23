import { useState, type ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'

interface AuthLayoutProps {
  title: string
  subtitle: string
  children: ReactNode
  footer?: ReactNode
}

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: AuthLayoutProps) {
  const [bgFailed, setBgFailed] = useState(false)

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-sage-50 via-canvas to-sage-100 px-4 py-10 sm:px-6">
      {!bgFailed && (
        <img
          src="/assets/auth-bg.jpg"
          alt=""
          aria-hidden="true"
          decoding="async"
          fetchPriority="low"
          onError={() => setBgFailed(true)}
          className="pointer-events-none fixed inset-0 h-full w-full object-cover object-center"
        />
      )}

      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-gradient-to-b from-canvas/80 via-canvas/70 to-forest-700/20 backdrop-blur-[2px]"
      />

      <div className="relative z-10 w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-3 rounded-xl bg-surface/85 px-4 py-2 shadow-xs backdrop-blur-sm"
          >
            <img
              src="/assets/enviroguard-logo.png"
              alt=""
              aria-hidden="true"
              className="h-10 w-10 shrink-0 object-contain"
            />
            <span className="text-xl leading-tight font-bold tracking-tight text-forest-600">
              EnviroGuard
            </span>
          </Link>
        </div>

        <section className="rounded-2xl border border-border-subtle bg-surface/95 p-6 shadow-lg backdrop-blur-sm sm:p-8">
          <h1 className="text-xl font-bold tracking-tight text-ink-strong">
            {title}
          </h1>
          <p className="mt-1.5 text-sm text-ink-subtle">{subtitle}</p>

          <div className="mt-6">{children}</div>

          {footer && (
            <div className="mt-6 border-t border-border-muted pt-4 text-center text-xs text-ink-muted">
              {footer}
            </div>
          )}
        </section>

        <div className="mt-5 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full bg-surface/85 px-3.5 py-1.5 text-xs font-semibold text-forest-600 shadow-xs backdrop-blur-sm transition-colors hover:bg-surface hover:text-forest-700"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            Back to public dashboard
          </Link>
        </div>
      </div>
    </div>
  )
}
