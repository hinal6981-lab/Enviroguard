import { supabase } from '@/lib/supabaseClient'
import { MONITORED_REGIONS, TREND_METRIC_OPTIONS } from '@/services/airQuality/config'
import type { Database, Json } from '@/types/database'
import type {
  HistoryRange,
  MonitoredRegionConfig,
  TrendMetricKey,
} from '@/types/airQuality'

export interface UserPreferences {
  defaultRegions: string[]
  defaultHistoryRange: HistoryRange
  defaultTrendMetric: TrendMetricKey
  showRecentAlerts: boolean
  notificationsEnabled: boolean
  trackedLocations: MonitoredRegionConfig[] | null
}

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  defaultRegions: MONITORED_REGIONS.map((region) => region.id),
  defaultHistoryRange: '7d',
  defaultTrendMetric: 'pm2_5',
  showRecentAlerts: true,
  notificationsEnabled: true,
  trackedLocations: null,
}

const VALID_METRICS = new Set<TrendMetricKey>(
  TREND_METRIC_OPTIONS.map((item) => item.value),
)

function parseTrackedLocations(raw: unknown): MonitoredRegionConfig[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null

  const seen = new Set<string>()
  const valid: MonitoredRegionConfig[] = []

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const candidate = item as Partial<MonitoredRegionConfig>
    if (
      typeof candidate.id !== 'string' ||
      typeof candidate.shortName !== 'string' ||
      typeof candidate.name !== 'string' ||
      typeof candidate.latitude !== 'number' ||
      typeof candidate.longitude !== 'number' ||
      !Number.isFinite(candidate.latitude) ||
      !Number.isFinite(candidate.longitude)
    ) {
      continue
    }
    if (seen.has(candidate.id)) continue
    seen.add(candidate.id)
    valid.push({
      id: candidate.id,
      shortName: candidate.shortName,
      name: candidate.name,
      zoneType:
        typeof candidate.zoneType === 'string'
          ? candidate.zoneType
          : 'India · Model Location',
      latitude: candidate.latitude,
      longitude: candidate.longitude,
      coordinatesKind: 'region-reference',
      note:
        typeof candidate.note === 'string'
          ? candidate.note
          : 'Modeled atmospheric estimate for selected Indian coordinates (not a physical monitoring station).',
    })
  }

  return valid.length > 0 ? valid : null
}

function parseSettingsJson(settingsJson: Json | null | undefined): {
  defaultTrendMetric: TrendMetricKey
  showRecentAlerts: boolean
  trackedLocations: MonitoredRegionConfig[] | null
} {
  if (!settingsJson || typeof settingsJson !== 'object' || Array.isArray(settingsJson)) {
    return {
      defaultTrendMetric: DEFAULT_USER_PREFERENCES.defaultTrendMetric,
      showRecentAlerts: DEFAULT_USER_PREFERENCES.showRecentAlerts,
      trackedLocations: null,
    }
  }

  const record = settingsJson as Record<string, unknown>
  const dashboard =
    record.dashboard &&
    typeof record.dashboard === 'object' &&
    !Array.isArray(record.dashboard)
      ? (record.dashboard as Record<string, unknown>)
      : {}

  const rawMetric = dashboard.defaultTrendMetric
  const defaultTrendMetric =
    typeof rawMetric === 'string' && VALID_METRICS.has(rawMetric as TrendMetricKey)
      ? (rawMetric as TrendMetricKey)
      : DEFAULT_USER_PREFERENCES.defaultTrendMetric

  const showRecentAlerts =
    typeof dashboard.showRecentAlerts === 'boolean'
      ? dashboard.showRecentAlerts
      : DEFAULT_USER_PREFERENCES.showRecentAlerts

  return {
    defaultTrendMetric,
    showRecentAlerts,
    trackedLocations: parseTrackedLocations(record.trackedLocations),
  }
}

function buildSettingsJson(preferences: UserPreferences): Json {
  return {
    dashboard: {
      defaultTrendMetric: preferences.defaultTrendMetric,
      showRecentAlerts: preferences.showRecentAlerts,
    },
    ...(preferences.trackedLocations
      ? {
          trackedLocations: preferences.trackedLocations.map((loc) => ({
            id: loc.id,
            shortName: loc.shortName,
            name: loc.name,
            zoneType: loc.zoneType,
            latitude: loc.latitude,
            longitude: loc.longitude,
            coordinatesKind: loc.coordinatesKind,
            note: loc.note,
          })),
        }
      : {}),
  } as Json
}

export async function fetchUserPreferences(
  userId: string,
): Promise<UserPreferences> {
  if (!supabase) return DEFAULT_USER_PREFERENCES

  const { data, error } = await supabase
    .from('user_preferences')
    .select(
      'default_regions, default_history_range, notifications_enabled, settings_json',
    )
    .eq('user_id', userId)
    .maybeSingle()

  if (error) {
    throw new Error('Unable to load user preferences from Supabase.')
  }

  if (!data) {
    return DEFAULT_USER_PREFERENCES
  }

  const validRegionIds = new Set(MONITORED_REGIONS.map((r) => r.id))
  const filteredRegions = (data.default_regions ?? []).filter((id) =>
    validRegionIds.has(id),
  )
  const extra = parseSettingsJson(data.settings_json)

  return {
    defaultRegions:
      filteredRegions.length > 0
        ? filteredRegions
        : DEFAULT_USER_PREFERENCES.defaultRegions,
    defaultHistoryRange: data.default_history_range ?? '7d',
    defaultTrendMetric: extra.defaultTrendMetric,
    showRecentAlerts: extra.showRecentAlerts,
    notificationsEnabled: data.notifications_enabled ?? true,
    trackedLocations: extra.trackedLocations,
  }
}

export async function upsertUserPreferences(
  userId: string,
  preferences: UserPreferences,
): Promise<UserPreferences> {
  if (!supabase) return preferences

  const existing = await fetchUserPreferences(userId).catch(
    () => DEFAULT_USER_PREFERENCES,
  )
  const merged: UserPreferences = {
    ...preferences,
    trackedLocations:
      preferences.trackedLocations ?? existing.trackedLocations,
  }

  const payload: Database['public']['Tables']['user_preferences']['Insert'] = {
    user_id: userId,
    default_regions: merged.defaultRegions,
    default_history_range: merged.defaultHistoryRange,
    notifications_enabled: merged.notificationsEnabled,
    settings_json: buildSettingsJson(merged),
  }

  const { error } = await supabase
    .from('user_preferences')
    .upsert(payload, { onConflict: 'user_id' })

  if (error) {
    throw new Error('Unable to save user preferences to Supabase.')
  }

  return merged
}

export async function upsertUserTrackedLocations(
  userId: string,
  trackedLocations: MonitoredRegionConfig[] | null,
): Promise<void> {
  if (!supabase) return

  const existing = await fetchUserPreferences(userId).catch(
    () => DEFAULT_USER_PREFERENCES,
  )
  const updated: UserPreferences = {
    ...existing,
    trackedLocations,
  }

  const payload: Database['public']['Tables']['user_preferences']['Insert'] = {
    user_id: userId,
    default_regions: updated.defaultRegions,
    default_history_range: updated.defaultHistoryRange,
    notifications_enabled: updated.notificationsEnabled,
    settings_json: buildSettingsJson(updated),
  }

  const { error } = await supabase
    .from('user_preferences')
    .upsert(payload, { onConflict: 'user_id' })

  if (error) {
    throw new Error('Unable to save tracked locations to Supabase.')
  }
}
