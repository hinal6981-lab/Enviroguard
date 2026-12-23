import { supabase } from '@/lib/supabaseClient'
import {
  getDefaultThresholds,
  THRESHOLD_RULE_DEFINITIONS,
  validateThresholdLevels,
  type ThresholdConfigMap,
  type ThresholdLevels,
  type ThresholdParameterId,
} from '@/services/airQuality/alertRules'
import type { Database } from '@/types/database'

export async function fetchUserThresholds(
  userId: string,
): Promise<ThresholdConfigMap> {
  const defaults = getDefaultThresholds()
  if (!supabase) return defaults

  const { data, error } = await supabase
    .from('alert_thresholds')
    .select(
      'pollutant_id, low_value, moderate_value, high_value, critical_value',
    )
    .eq('user_id', userId)

  if (error) {
    throw new Error('Unable to load custom alert thresholds from Supabase.')
  }

  const merged: ThresholdConfigMap = { ...defaults }

  for (const row of data ?? []) {
    const paramId = row.pollutant_id as ThresholdParameterId
    const candidate: ThresholdLevels = {
      low: row.low_value,
      moderate: row.moderate_value,
      high: row.high_value,
      critical: row.critical_value,
    }
    if (paramId in merged && validateThresholdLevels(candidate) === null) {
      merged[paramId] = candidate
    }
  }

  return merged
}

export async function upsertUserThreshold(options: {
  userId: string
  parameterId: ThresholdParameterId
  levels: ThresholdLevels
}): Promise<void> {
  if (!supabase) return

  const { userId, parameterId, levels } = options
  const validationError = validateThresholdLevels(levels)
  if (validationError) {
    throw new Error(validationError)
  }

  const unit =
    THRESHOLD_RULE_DEFINITIONS.find((rule) => rule.id === parameterId)?.unit ??
    'µg/m³'

  const payload: Database['public']['Tables']['alert_thresholds']['Insert'] = {
    user_id: userId,
    pollutant_id: parameterId,
    unit,
    low_value: levels.low,
    moderate_value: levels.moderate,
    high_value: levels.high,
    critical_value: levels.critical,
  }

  const { error } = await supabase
    .from('alert_thresholds')
    .upsert(payload, { onConflict: 'user_id,pollutant_id' })

  if (error) {
    throw new Error('Unable to save threshold configuration to Supabase.')
  }
}

export async function deleteUserThresholds(userId: string): Promise<void> {
  if (!supabase) return

  const { error } = await supabase
    .from('alert_thresholds')
    .delete()
    .eq('user_id', userId)

  if (error) {
    throw new Error('Unable to reset custom thresholds in Supabase.')
  }
}
