import type { ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/features/auth/useAuth'

interface ProtectedRouteProps {
  children: ReactNode
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, isLoading, isConfigured } = useAuth()
  const location = useLocation()

  if (!isConfigured) {
    return (
      <section className="rounded-xl border border-status-info-dot/25 bg-status-info-bg/65 p-6 text-sm text-status-info-text">
        <h1 className="text-base font-bold text-ink-strong">
          Authentication not configured
        </h1>
        <p className="mt-2 text-xs leading-relaxed">
          Add <code>VITE_SUPABASE_URL</code> and{' '}
          <code>VITE_SUPABASE_ANON_KEY</code> to <code>.env.local</code> to
          enable sign-in and private account settings. Public environmental
          monitoring pages remain available without signing in.
        </p>
      </section>
    )
  }

  if (isLoading) {
    return (
      <div
        className="flex min-h-[40vh] flex-col items-center justify-center gap-2 text-xs text-ink-subtle"
        role="status"
        aria-live="polite"
      >
        <Loader2
          size={20}
          aria-hidden="true"
          className="animate-spin text-forest-600"
        />
        <span>Checking session...</span>
      </div>
    )
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    )
  }

  return <>{children}</>
}
