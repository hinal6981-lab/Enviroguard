import { useEffect, useState, type FormEvent } from 'react'
import { AlertCircle, CheckCircle2, KeyRound, Loader2, Mail } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthLayout } from '@/features/auth/components/AuthLayout'
import { useAuth } from '@/features/auth/useAuth'

const inputClassName =
  'w-full rounded-lg border border-border-input bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-forest-600'

export function ResetPasswordPage() {
  const {
    requestPasswordReset,
    updatePassword,
    isRecoveryMode,
    isConfigured,
    clearRecoveryMode,
  } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    document.title = 'Reset Password — EnviroGuard'
  }, [])

  const handleRequestReset = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setSuccessMessage(null)

    if (!email.trim()) {
      setError('Please enter your email address.')
      return
    }

    setIsSubmitting(true)
    const result = await requestPasswordReset(email)
    setIsSubmitting(false)

    if (result.error) {
      setError(result.error)
      return
    }

    setSuccessMessage(
      result.message ??
        'If an account exists for that email, a password reset link has been sent.',
    )
  }

  const handleUpdatePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setSuccessMessage(null)

    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setIsSubmitting(true)
    const result = await updatePassword(newPassword)
    setIsSubmitting(false)

    if (result.error) {
      setError(result.error)
      return
    }

    setSuccessMessage(result.message ?? 'Your password has been updated.')
    setNewPassword('')
    setConfirmPassword('')
    clearRecoveryMode()
    window.setTimeout(() => {
      navigate('/settings', { replace: true })
    }, 1200)
  }

  return (
    <AuthLayout
      title={isRecoveryMode ? 'Set a new password' : 'Reset your password'}
      subtitle={
        isRecoveryMode
          ? 'Enter a new password for your EnviroGuard account.'
          : 'Enter your email address and we will send you a password reset link.'
      }
      footer={
        <Link
          to="/login"
          className="font-semibold text-forest-600 hover:underline"
        >
          Return to sign in
        </Link>
      }
    >
      {!isConfigured && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-lg border border-status-info-dot/30 bg-status-info-bg px-3.5 py-2.5 text-xs text-status-info-text"
        >
          <AlertCircle size={15} aria-hidden="true" className="mt-0.5 shrink-0" />
          <span>
            Supabase credentials are not configured in this environment.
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

      {isRecoveryMode ? (
        <form onSubmit={handleUpdatePassword} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="new-password"
              className="mb-1.5 block text-xs font-semibold text-ink"
            >
              New password
            </label>
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              required
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              placeholder="Minimum 8 characters"
              disabled={!isConfigured || isSubmitting}
              className={inputClassName}
            />
          </div>

          <div>
            <label
              htmlFor="confirm-new-password"
              className="mb-1.5 block text-xs font-semibold text-ink"
            >
              Confirm new password
            </label>
            <input
              id="confirm-new-password"
              type="password"
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Re-enter your new password"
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
                Updating password...
              </>
            ) : (
              <>
                <KeyRound size={16} aria-hidden="true" />
                Update password
              </>
            )}
          </button>
        </form>
      ) : (
        <form onSubmit={handleRequestReset} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="reset-email"
              className="mb-1.5 block text-xs font-semibold text-ink"
            >
              Email address
            </label>
            <input
              id="reset-email"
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

          <button
            type="submit"
            disabled={!isConfigured || isSubmitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-forest-600 px-4 py-2.5 text-sm font-semibold text-surface transition-colors hover:bg-forest-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={16} aria-hidden="true" className="animate-spin" />
                Sending reset link...
              </>
            ) : (
              <>
                <Mail size={16} aria-hidden="true" />
                Send reset link
              </>
            )}
          </button>
        </form>
      )}
    </AuthLayout>
  )
}
