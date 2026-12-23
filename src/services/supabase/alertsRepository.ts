import { supabase } from '@/lib/supabaseClient'
import type { GeneratedAlert } from '@/services/airQuality/alertRules'
import type { Database } from '@/types/database'

export interface UserAlertStateMap {
  readIds: string[]
  dismissedIds: string[]
}

export async function fetchUserAlertStates(
  userId: string,
): Promise<UserAlertStateMap> {
  if (!supabase) {
    return { readIds: [], dismissedIds: [] }
  }

  const { data, error } = await supabase
    .from('alerts')
    .select('dedup_key, is_read, is_dismissed')
    .eq('user_id', userId)

  if (error) {
    throw new Error('Unable to load synced alert states from Supabase.')
  }

  const readIds: string[] = []
  const dismissedIds: string[] = []

  for (const row of data ?? []) {
    if (row.is_read) readIds.push(row.dedup_key)
    if (row.is_dismissed) dismissedIds.push(row.dedup_key)
  }

  return { readIds, dismissedIds }
}

export async function upsertUserAlertState(options: {
  userId: string
  alert: GeneratedAlert
  isRead: boolean
  isDismissed: boolean
}): Promise<void> {
  if (!supabase) return

  const { userId, alert, isRead, isDismissed } = options

  const payload: Database['public']['Tables']['alerts']['Insert'] = {
    user_id: userId,
    dedup_key: alert.dedupKey,
    location_name: alert.locationName,
    pollutant: alert.parameter,
    measured_value: alert.readingValue,
    unit: alert.readingUnit,
    threshold_value: alert.thresholdValue,
    threshold_source: alert.referenceSource,
    severity: alert.severity,
    alert_type: alert.classification,
    source_name: alert.sourceName,
    measured_at: alert.timestamp,
    is_read: isRead,
    is_dismissed: isDismissed,
  }

  const { error } = await supabase
    .from('alerts')
    .upsert(payload, { onConflict: 'user_id,dedup_key' })

  if (error) {
    throw new Error('Unable to sync alert state to Supabase.')
  }
}

export async function restoreUserDismissedAlerts(
  userId: string,
): Promise<void> {
  if (!supabase) return

  const { error } = await supabase
    .from('alerts')
    .update({ is_dismissed: false })
    .eq('user_id', userId)
    .eq('is_dismissed', true)

  if (error) {
    throw new Error('Unable to restore dismissed alerts in Supabase.')
  }
}
