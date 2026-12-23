import { useEffect, useState, type FormEvent } from 'react'
import { AlertCircle, CheckCircle2, Loader2, UserPlus } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthLayout } from '@/features/auth/components/AuthLayout'
import { useAuth } from '@/features/auth/useAuth'

const inputClassName =
  'w-full rounded-lg border border-border-input bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-forest-600'

export function RegisterPage() {
  const { signUp, user, isConfigured } = useAuth()
  const navigate = useNavigate()

  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    document.title = 'Create Account — EnviroGuard'
  }, [])

  useEffect(() => {
    if (user) {
      navigate('/settings', { replace: true })
    }
  }, [user, navigate])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setSuccessMessage(null)

    if (!displayName.trim()) {
      setError('Please enter your display name.')
      return
    }
    if (!email.trim()) {
      setError('Please enter a valid email address.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setIsSubmitting(true)
    const result = await signUp(email, password, displayName)
    setIsSubmitting(false)

    if (result.error) {
      setError(result.error)
      return
    }

    if (result.message) {
      setSuccessMessage(result.message)
      setPassword('')
      setConfirmPassword('')
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Register to manage personal settings and save your alert preferences."
      footer={
        <>
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-forest-600 hover:underline"
          >
            Sign in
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

      {successMessage && (
        <div
          role="status"
          className="mb-4 flex items-start gap-2 rounded-lg border border-status-good-dot/30 bg-status-good-bg px-3.5 py-2.5 text-xs font-medium text-status-good-text"
        >
          <CheckCircle2 size={15} aria-hidden="true" className="mt-0.5 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label
            htmlFor="register-name"
            className="mb-1.5 block text-xs font-semibold text-ink"
          >
            Display name
          </label>
          <input
            id="register-name"
            type="text"
            autoComplete="name"
            required
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            placeholder="Your name"
            disabled={!isConfigured || isSubmitting}
            className={inputClassName}
          />
        </div>

        <div>
          <label
            htmlFor="register-email"
            className="mb-1.5 block text-xs font-semibold text-ink"
          >
            Email address
          </label>
          <input
            id="register-email"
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
          <label
            htmlFor="register-password"
            className="mb-1.5 block text-xs font-semibold text-ink"
          >
            Password
          </label>
          <input
            id="register-password"
            type="password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Minimum 8 characters"
            disabled={!isConfigured || isSubmitting}
            className={inputClassName}
          />
        </div>

        <div>
          <label
            htmlFor="register-confirm-password"
            className="mb-1.5 block text-xs font-semibold text-ink"
          >
            Confirm password
          </label>
          <input
            id="register-confirm-password"
            type="password"
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="Re-enter your password"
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
              Creating account...
            </>
          ) : (
            <>
              <UserPlus size={16} aria-hidden="true" />
              Create account
            </>
          )}
        </button>
      </form>
    </AuthLayout>
  )
}
