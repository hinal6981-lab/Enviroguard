import { useEffect, useState, type FormEvent } from 'react'
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Gauge,
  Info,
  Loader2,
  LogOut,
  Save,
  Sliders,
  User,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Badge } from '@/components/ui/Badge'
import { PageHeader } from '@/components/ui/PageHeader'
import { Panel } from '@/components/ui/Panel'
import { useAuth } from '@/features/auth/useAuth'
import { cn } from '@/lib/cn'
import { supabase } from '@/lib/supabaseClient'
import { MONITORED_REGIONS } from '@/services/airQuality/config'
import {
  DEFAULT_USER_PREFERENCES,
  fetchUserPreferences,
  upsertUserPreferences,
  type UserPreferences,
} from '@/services/supabase/preferencesRepository'
import type { HistoryRange } from '@/types/airQuality'

const inputClassName =
  'w-full rounded-lg border border-border-input bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-subtle focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-forest-600 disabled:cursor-not-allowed disabled:opacity-75'

export function SettingsPage() {
  const { user, profile, refreshProfile, signOut } = useAuth()
  const navigate = useNavigate()

  const [draftDisplayName, setDraftDisplayName] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saveMessage, setSaveMessage] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const [loadedPreferences, setLoadedPreferences] =
    useState<UserPreferences | null>(null)
  const [draftPreferences, setDraftPreferences] =
    useState<UserPreferences | null>(null)
  const [prefLoadError, setPrefLoadError] = useState<string | null>(null)
  const [prefSaveError, setPrefSaveError] = useState<string | null>(null)
  const [prefSaveMessage, setPrefSaveMessage] = useState<string | null>(null)
  const [isSavingPrefs, setIsSavingPrefs] = useState(false)

  const displayName = draftDisplayName ?? profile?.display_name ?? ''
  const preferences =
    draftPreferences ?? loadedPreferences ?? DEFAULT_USER_PREFERENCES

  useEffect(() => {
    if (!user?.id) return
    let active = true

    fetchUserPreferences(user.id)
      .then((prefs) => {
        if (!active) return
        setLoadedPreferences(prefs)
        setPrefLoadError(null)
      })
      .catch((err) => {
        if (!active) return
        setPrefLoadError(
          err instanceof Error
            ? err.message
            : 'Unable to load saved preferences.',
        )
      })

    return () => {
      active = false
    }
  }, [user?.id])

  const handleSaveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!supabase || !user) return

    setSaveError(null)
    setSaveMessage(null)

    const trimmed = displayName.trim()
    if (!trimmed) {
      setSaveError('Display name cannot be empty.')
      return
    }

    setIsSaving(true)
    const { error } = await supabase
      .from('profiles')
      .update({ display_name: trimmed })
      .eq('id', user.id)
    setIsSaving(false)

    if (error) {
      setSaveError(error.message || 'Unable to update your profile.')
      return
    }

    await refreshProfile()
    setDraftDisplayName(null)
    setSaveMessage('Profile updated in Supabase.')
  }

  const handleSignOut = async () => {
    await signOut()
    navigate('/', { replace: true })
  }

  const togglePreferredRegion = (regionId: string) => {
    setPrefSaveError(null)
    setPrefSaveMessage(null)
    const exists = preferences.defaultRegions.includes(regionId)
    if (exists && preferences.defaultRegions.length <= 1) {
      setPrefSaveError('Select at least one default monitoring region.')
      return
    }
    const nextRegions = exists
      ? preferences.defaultRegions.filter((id) => id !== regionId)
      : [...preferences.defaultRegions, regionId]
    setDraftPreferences({
      ...preferences,
      defaultRegions: nextRegions,
    })
  }

  const setPreferredRange = (range: HistoryRange) => {
    setPrefSaveError(null)
    setPrefSaveMessage(null)
    setDraftPreferences({
      ...preferences,
      defaultHistoryRange: range,
    })
  }

  const setNotificationsEnabled = (enabled: boolean) => {
    setPrefSaveError(null)
    setPrefSaveMessage(null)
    setDraftPreferences({
      ...preferences,
      notificationsEnabled: enabled,
    })
  }

  const handleSavePreferences = async () => {
    if (!user?.id) return
    setPrefSaveError(null)
    setPrefSaveMessage(null)
    setIsSavingPrefs(true)
    try {
      const saved = await upsertUserPreferences(user.id, preferences)
      setLoadedPreferences(saved)
      setDraftPreferences(null)
      setPrefSaveMessage('Preferences saved to Supabase.')
    } catch (err) {
      setPrefSaveError(
        err instanceof Error
          ? err.message
          : 'Unable to save preferences to Supabase.',
      )
    } finally {
      setIsSavingPrefs(false)
    }
  }

  return (
    <div className="space-y-5 lg:space-y-6">
      <PageHeader
        eyebrow="Account & Workspace"
        title="Settings"
        description="Manage your authenticated EnviroGuard profile and review active monitoring configuration."
        action={
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex items-center gap-2 rounded-lg border border-border-input bg-surface px-3.5 py-2 text-xs font-semibold text-ink-secondary transition-colors hover:bg-surface-muted"
          >
            <LogOut size={14} aria-hidden="true" />
            Sign out
          </button>
        }
      />

      <div className="flex items-start gap-2.5 rounded-xl border border-status-good-dot/25 bg-status-good-bg/55 px-4 py-3 text-xs text-status-good-text">
        <Info size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
        <p>
          Signed in as <strong>{user?.email}</strong>. Your profile, workspace
          preferences, alert states, and custom thresholds are protected by
          Supabase Row Level Security (only you can view or update your own
          records; account role changes require server-side admin control).
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Panel
          title="Profile Settings"
          subtitle="Stored in public.profiles (protected by RLS)"
          action={
            <Badge tone="good" className="px-2.5 py-1">
              Authenticated
            </Badge>
          }
        >
          <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
            {saveError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-lg border border-status-danger-dot/30 bg-status-danger-bg px-3 py-2 text-xs font-medium text-status-danger-text"
              >
                <AlertCircle size={14} aria-hidden="true" />
                {saveError}
              </div>
            )}

            {saveMessage && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-lg border border-status-good-dot/30 bg-status-good-bg px-3 py-2 text-xs font-medium text-status-good-text"
              >
                <CheckCircle2 size={14} aria-hidden="true" />
                {saveMessage}
              </div>
            )}

            <div>
              <label
                htmlFor="profile-name"
                className="mb-1.5 block text-xs font-semibold text-ink"
              >
                Display Name
              </label>
              <input
                id="profile-name"
                type="text"
                value={displayName}
                onChange={(event) => {
                  setDraftDisplayName(event.target.value)
                  setSaveError(null)
                  setSaveMessage(null)
                }}
                placeholder="Enter your display name"
                disabled={isSaving}
                className={inputClassName}
              />
            </div>

            <div>
              <label
                htmlFor="profile-role"
                className="mb-1.5 block text-xs font-semibold text-ink"
              >
                Role
              </label>
              <input
                id="profile-role"
                type="text"
                value={profile?.role ?? 'user'}
                disabled
                readOnly
                className={inputClassName}
              />
            </div>

            <div>
              <label
                htmlFor="profile-email"
                className="mb-1.5 block text-xs font-semibold text-ink"
              >
                Email Address
              </label>
              <input
                id="profile-email"
                type="email"
                value={user?.email ?? ''}
                disabled
                readOnly
                className={inputClassName}
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-ink-subtle">
                <User size={13} aria-hidden="true" />
                Account ID synced with Supabase Auth
              </span>
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-forest-600 px-3.5 py-2 text-xs font-semibold text-surface transition-colors hover:bg-forest-700 disabled:opacity-60"
              >
                {isSaving ? (
                  <>
                    <Loader2 size={14} aria-hidden="true" className="animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save size={14} aria-hidden="true" />
                    Save profile
                  </>
                )}
              </button>
            </div>
          </form>
        </Panel>

        <Panel
          title="Monitoring Preferences"
          subtitle="Stored in public.user_preferences (synced across devices)"
          action={<Sliders size={18} aria-hidden="true" className="text-sage-400" />}
        >
          <div className="mt-4 space-y-4">
            {prefLoadError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-lg border border-status-warning-dot/30 bg-status-warning-bg px-3 py-2 text-xs font-medium text-status-warning-text"
              >
                <AlertCircle size={14} aria-hidden="true" />
                {prefLoadError}
              </div>
            )}

            {prefSaveError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-lg border border-status-danger-dot/30 bg-status-danger-bg px-3 py-2 text-xs font-medium text-status-danger-text"
              >
                <AlertCircle size={14} aria-hidden="true" />
                {prefSaveError}
              </div>
            )}

            {prefSaveMessage && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-lg border border-status-good-dot/30 bg-status-good-bg px-3 py-2 text-xs font-medium text-status-good-text"
              >
                <CheckCircle2 size={14} aria-hidden="true" />
                {prefSaveMessage}
              </div>
            )}

            <div>
              <span className="mb-1.5 block text-xs font-semibold text-ink">
                Default Analytics Regions (All-India Reference Points)
              </span>
              <div className="flex flex-wrap gap-2">
                {MONITORED_REGIONS.map((region) => {
                  const selected = preferences.defaultRegions.includes(region.id)
                  return (
                    <button
                      key={region.id}
                      type="button"
                      onClick={() => togglePreferredRegion(region.id)}
                      disabled={isSavingPrefs}
                      aria-pressed={selected}
                      className={cn(
                        'rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors',
                        selected
                          ? 'border-forest-600 bg-forest-600 text-surface'
                          : 'border-border-input bg-canvas text-ink-secondary hover:bg-surface-muted',
                      )}
                    >
                      {region.name}
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="default-history-range"
                className="mb-1.5 block text-xs font-semibold text-ink"
              >
                Default Analytics Timeframe
              </label>
              <select
                id="default-history-range"
                value={preferences.defaultHistoryRange}
                onChange={(event) =>
                  setPreferredRange(event.target.value as HistoryRange)
                }
                disabled={isSavingPrefs}
                className={inputClassName}
              >
                <option value="24h">Last 24 Hours</option>
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="active-provider"
                className="mb-1.5 block text-xs font-semibold text-ink"
              >
                Active Data Provider
              </label>
              <input
                id="active-provider"
                type="text"
                value="Open-Meteo / CAMS + CPCB & OpenAQ (Supabase)"
                disabled
                readOnly
                className={inputClassName}
              />
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => void handleSavePreferences()}
                disabled={isSavingPrefs}
                className="inline-flex items-center gap-1.5 rounded-lg bg-forest-600 px-3.5 py-2 text-xs font-semibold text-surface transition-colors hover:bg-forest-700 disabled:opacity-60"
              >
                {isSavingPrefs ? (
                  <>
                    <Loader2 size={14} aria-hidden="true" className="animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save size={14} aria-hidden="true" />
                    Save preferences
                  </>
                )}
              </button>
            </div>
          </div>
        </Panel>

        <Panel
          title="Notification Preferences"
          subtitle="In-app alerts synced via public.user_preferences; Email/SMS requires server-side configuration"
          action={<Bell size={18} aria-hidden="true" className="text-sage-400" />}
        >
          <div className="mt-4 space-y-3 text-xs text-ink-secondary">
            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border-muted bg-canvas p-3">
              <input
                type="checkbox"
                checked={preferences.notificationsEnabled}
                onChange={(event) =>
                  setNotificationsEnabled(event.target.checked)
                }
                disabled={isSavingPrefs}
                className="mt-0.5 h-4 w-4 rounded border-border-input accent-forest-600"
              />
              <span>
                <span className="block font-semibold text-ink">
                  Enable in-app threshold alert notifications
                </span>
                <span className="mt-0.5 block text-ink-subtle">
                  Evaluated on Dashboard and Alerts pages using retrieved
                  Open-Meteo / CAMS readings. Click &ldquo;Save preferences&rdquo;
                  above to persist across devices.
                </span>
              </span>
            </label>
            <p className="rounded-lg border border-border-muted bg-canvas p-3">
              Email and SMS delivery remain out of scope until server-side
              messaging channels are configured.
            </p>
          </div>
        </Panel>

        <Panel
          title="Active Alert Thresholds"
          subtitle="Documented reference breakpoints — customize and sync to your account on the Alerts page"
          action={
            <Link
              to="/alerts"
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold text-sage-600 transition-colors hover:bg-sage-50"
            >
              <Gauge size={14} aria-hidden="true" />
              Configure on Alerts
            </Link>
          }
        >
          <dl className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
            <div className="rounded-lg border border-border-muted bg-canvas p-3">
              <dt className="font-semibold text-ink">US AQI (US EPA)</dt>
              <dd className="mt-0.5 text-ink-subtle">Low ≥ 51 · Mod ≥ 101 · High ≥ 151 · Crit ≥ 201</dd>
            </div>
            <div className="rounded-lg border border-border-muted bg-canvas p-3">
              <dt className="font-semibold text-ink">PM2.5 (CPCB 24h)</dt>
              <dd className="mt-0.5 text-ink-subtle">Mod ≥ 60 · High ≥ 90 · Crit ≥ 120 µg/m³</dd>
            </div>
            <div className="rounded-lg border border-border-muted bg-canvas p-3">
              <dt className="font-semibold text-ink">PM10 (CPCB 24h)</dt>
              <dd className="mt-0.5 text-ink-subtle">Mod ≥ 100 · High ≥ 250 · Crit ≥ 350 µg/m³</dd>
            </div>
            <div className="rounded-lg border border-border-muted bg-canvas p-3">
              <dt className="font-semibold text-ink">NO2 / SO2 (CPCB 24h)</dt>
              <dd className="mt-0.5 text-ink-subtle">Moderate ≥ 80 µg/m³</dd>
            </div>
            <div className="rounded-lg border border-border-muted bg-canvas p-3">
              <dt className="font-semibold text-ink">O3 (CPCB 8h)</dt>
              <dd className="mt-0.5 text-ink-subtle">Moderate ≥ 100 µg/m³</dd>
            </div>
            <div className="rounded-lg border border-border-muted bg-canvas p-3">
              <dt className="font-semibold text-ink">CO (CPCB 8h)</dt>
              <dd className="mt-0.5 text-ink-subtle">Moderate ≥ 2000 µg/m³ (2.0 mg/m³)</dd>
            </div>
          </dl>
        </Panel>
      </div>
    </div>
  )
}
