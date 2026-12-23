import type { ReactNode } from 'react'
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
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-10 sm:px-6">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <Link to="/" className="inline-flex items-center gap-3 rounded-xl">
            <img
              src="/assets/enviroguard-logo.png"
              alt=""
              aria-hidden="true"
              className="h-11 w-11 shrink-0 object-contain"
            />
            <div className="text-left">
              <p className="text-xl leading-tight font-bold tracking-tight text-ink-strong">
                EnviroGuard
              </p>
              <p className="text-[10px] font-semibold tracking-[0.1em] text-ink-subtle uppercase">
                Environmental Intel
              </p>
            </div>
          </Link>
        </div>

        <section className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-xs sm:p-8">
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
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-sage-600 transition-colors hover:text-forest-600"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            Back to public dashboard
          </Link>
        </div>
      </div>
    </div>
  )
}
