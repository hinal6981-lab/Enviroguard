import { ArrowLeft, Compass } from 'lucide-react'
import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <section className="flex min-h-[60vh] flex-col items-center justify-center rounded-xl border border-border-subtle bg-surface px-6 py-16 text-center">
      <div
        aria-hidden="true"
        className="grid h-14 w-14 place-items-center rounded-2xl bg-sage-50 text-forest-600"
      >
        <Compass size={28} />
      </div>
      <p className="mt-5 text-xs font-bold tracking-[0.14em] text-sage-400 uppercase">
        Error 404
      </p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink-strong sm:text-3xl">
        Page not found
      </h1>
      <p className="mt-2 max-w-md text-sm text-ink-subtle">
        The EnviroGuard page you are looking for does not exist or may have been moved.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex items-center gap-2 rounded-lg bg-forest-600 px-4 py-2.5 text-sm font-semibold text-surface transition-colors hover:bg-forest-700"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to Dashboard
      </Link>
    </section>
  )
}
