import { useEffect, useState, type FormEvent } from 'react'
import { AlertCircle, Loader2, LogIn } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AuthLayout } from '@/features/auth/components/AuthLayout'
import { useAuth } from '@/features/auth/useAuth'

const inputClassName =
  'w-full rounded-lg border border-border-input bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-forest-600'

export function LoginPage() {
  const { signIn, user, isConfigured } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const redirectTo =
    (location.state as { from?: string } | null)?.from || '/settings'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    document.title = 'Sign In — EnviroGuard'
  }, [])

  useEffect(() => {
    if (user) {
      navigate(redirectTo, { replace: true })
    }
  }, [user, navigate, redirectTo])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.')
      return
    }

    setIsSubmitting(true)
    const result = await signIn(email, password)
    setIsSubmitting(false)

    if (result.error) {
      setError(result.error)
      return
    }

    navigate(redirectTo, { replace: true })
  }

  return (
    <AuthLayout
      title="Sign in to EnviroGuard"
      subtitle="Access your personal account settings and future synced preferences."
      footer={
        <>
          Don&apos;t have an account?{' '}
          <Link
            to="/register"
            className="font-semibold text-forest-600 hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      {!isConfigured && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-lg border border-status-info-dot/30 bg-status-info-bg px-3.5 py-2.5 text-xs text-status-info-text"
        >
          <AlertCircle size={15} aria-hidden="true" className="mt-0.5 shrink-0" />
          <span>
            Supabase credentials are not configured in this environment. Public
            monitoring pages remain available.
          </span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-lg border border-status-danger-dot/30 bg-status-danger-bg px-3.5 py-2.5 text-xs font-medium text-status-danger-text"
        >
          <AlertCircle size={15} aria-hidden="true" className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label
            htmlFor="login-email"
            className="mb-1.5 block text-xs font-semibold text-ink"
          >
            Email address
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            disabled={!isConfigured || isSubmitting}
            className={inputClassName}
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="login-password"
              className="text-xs font-semibold text-ink"
            >
              Password
            </label>
            <Link
              to="/reset-password"
              className="text-xs font-medium text-sage-600 hover:text-forest-600 hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter your password"
            disabled={!isConfigured || isSubmitting}
            className={inputClassName}
          />
        </div>

        <button
          type="submit"
          disabled={!isConfigured || isSubmitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-forest-600 px-4 py-2.5 text-sm font-semibold text-surface transition-colors hover:bg-forest-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 size={16} aria-hidden="true" className="animate-spin" />
              Signing in...
            </>
          ) : (
            <>
              <LogIn size={16} aria-hidden="true" />
              Sign in
            </>
          )}
        </button>
      </form>
    </AuthLayout>
  )
}
