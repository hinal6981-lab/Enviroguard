import { supabase } from '@/lib/supabaseClient'
import { MONITORED_REGIONS } from '@/services/airQuality/config'
import type { Database } from '@/types/database'
import type { HistoryRange } from '@/types/airQuality'

export interface UserPreferences {
  defaultRegions: string[]
  defaultHistoryRange: HistoryRange
  notificationsEnabled: boolean
}

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  defaultRegions: MONITORED_REGIONS.map((region) => region.id),
  defaultHistoryRange: '7d',
  notificationsEnabled: true,
}

export async function fetchUserPreferences(
  userId: string,
): Promise<UserPreferences> {
  if (!supabase) return DEFAULT_USER_PREFERENCES

  const { data, error } = await supabase
    .from('user_preferences')
    .select('default_regions, default_history_range, notifications_enabled')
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

  return {
    defaultRegions:
      filteredRegions.length > 0
        ? filteredRegions
        : DEFAULT_USER_PREFERENCES.defaultRegions,
    defaultHistoryRange: data.default_history_range ?? '7d',
    notificationsEnabled: data.notifications_enabled ?? true,
  }
}

export async function upsertUserPreferences(
  userId: string,
  preferences: UserPreferences,
): Promise<UserPreferences> {
  if (!supabase) return preferences

  const payload: Database['public']['Tables']['user_preferences']['Insert'] = {
    user_id: userId,
    default_regions: preferences.defaultRegions,
    default_history_range: preferences.defaultHistoryRange,
    notifications_enabled: preferences.notificationsEnabled,
  }

  const { error } = await supabase
    .from('user_preferences')
    .upsert(payload, { onConflict: 'user_id' })

  if (error) {
    throw new Error('Unable to save user preferences to Supabase.')
  }

  return preferences
}
