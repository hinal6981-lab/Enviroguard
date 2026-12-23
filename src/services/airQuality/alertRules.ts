import type { AirQualitySnapshot, LocationReading } from '@/types/airQuality'
import type { StatusTone } from '@/types/enviroguard'

export type AlertClassification = 'model-based' | 'station-observed'

export type AlertSeverity = 'Critical' | 'High' | 'Moderate' | 'Low'

export type ThresholdParameterId =
  | 'us-aqi'
  | 'pm25'
  | 'pm10'
  | 'no2'
  | 'so2'
  | 'co'
  | 'o3'

export interface ThresholdLevels {
  low: number
  moderate: number
  high: number
  critical: number
}

export type ThresholdConfigMap = Record<ThresholdParameterId, ThresholdLevels>

export interface ThresholdRuleDefinition {
  id: ThresholdParameterId
  parameter: string
  unit: string
  referenceSource: string
  unitConversionNote?: string
  defaults: ThresholdLevels
  extract: (location: LocationReading) => { value: number | null; unit: string }
}

export interface GeneratedAlert {
  id: string
  dedupKey: string
  locationId: string
  locationName: string
  parameterId: ThresholdParameterId
  parameter: string
  readingValue: number
  readingUnit: string
  thresholdValue: number
  thresholdLabel: string
  referenceSource: string
  isCustomThreshold: boolean
  severity: AlertSeverity
  severityRank: number
  tone: StatusTone
  timestamp: string
  sourceName: string
  classification: AlertClassification
  classificationLabel: 'Model-based alert' | 'Station-observed alert'
  title: string
  detail: string
}

export const SEVERITY_ORDER: Record<AlertSeverity, number> = {
  Critical: 4,
  High: 3,
  Moderate: 2,
  Low: 1,
}

export const SEVERITY_TONE: Record<AlertSeverity, StatusTone> = {
  Critical: 'danger',
  High: 'danger',
  Moderate: 'moderate',
  Low: 'info',
}

/**
 * Documented default threshold reference breakpoints:
 * - US AQI follows US EPA AQI categories (applied only to Open-Meteo `us_aqi`).
 * - Pollutant thresholds follow India CPCB NAAQS 24h/8h reference bands.
 *   Note: Open-Meteo returns CO in µg/m³ (2.0 mg/m³ = 2000 µg/m³).
 *
 * Users may override these locally in the browser as custom application
 * thresholds; custom values are explicitly flagged and never represented as
 * official government standards.
 */
export const THRESHOLD_RULE_DEFINITIONS: ThresholdRuleDefinition[] = [
  {
    id: 'us-aqi',
    parameter: 'US AQI',
    unit: 'US AQI',
    referenceSource: 'US EPA AQI scale',
    defaults: { low: 51, moderate: 101, high: 151, critical: 201 },
    extract: (loc) => ({ value: loc.aqi, unit: 'US AQI' }),
  },
  {
    id: 'pm25',
    parameter: 'PM2.5',
    unit: 'µg/m³',
    referenceSource: 'CPCB NAAQS (24h reference)',
    defaults: { low: 30, moderate: 60, high: 90, critical: 120 },
    extract: (loc) => ({
      value: loc.pollutants.pm25.value,
      unit: loc.pollutants.pm25.unit,
    }),
  },
  {
    id: 'pm10',
    parameter: 'PM10',
    unit: 'µg/m³',
    referenceSource: 'CPCB NAAQS (24h reference)',
    defaults: { low: 50, moderate: 100, high: 250, critical: 350 },
    extract: (loc) => ({
      value: loc.pollutants.pm10.value,
      unit: loc.pollutants.pm10.unit,
    }),
  },
  {
    id: 'no2',
    parameter: 'NO2',
    unit: 'µg/m³',
    referenceSource: 'CPCB NAAQS (24h reference)',
    defaults: { low: 40, moderate: 80, high: 180, critical: 280 },
    extract: (loc) => ({
      value: loc.pollutants.no2.value,
      unit: loc.pollutants.no2.unit,
    }),
  },
  {
    id: 'so2',
    parameter: 'SO2',
    unit: 'µg/m³',
    referenceSource: 'CPCB NAAQS (24h reference)',
    defaults: { low: 40, moderate: 80, high: 380, critical: 800 },
    extract: (loc) => ({
      value: loc.pollutants.so2.value,
      unit: loc.pollutants.so2.unit,
    }),
  },
  {
    id: 'o3',
    parameter: 'O3',
    unit: 'µg/m³',
    referenceSource: 'CPCB NAAQS (8h reference)',
    defaults: { low: 50, moderate: 100, high: 168, critical: 208 },
    extract: (loc) => ({
      value: loc.pollutants.o3.value,
      unit: loc.pollutants.o3.unit,
    }),
  },
  {
    id: 'co',
    parameter: 'CO',
    unit: 'µg/m³',
    referenceSource: 'CPCB NAAQS (8h reference)',
    unitConversionNote: '2.0 mg/m³ = 2000 µg/m³',
    defaults: { low: 1000, moderate: 2000, high: 10000, critical: 17000 },
    extract: (loc) => ({
      value: loc.pollutants.co.value,
      unit: loc.pollutants.co.unit,
    }),
  },
]

export function getDefaultThresholds(): ThresholdConfigMap {
  return THRESHOLD_RULE_DEFINITIONS.reduce((acc, rule) => {
    acc[rule.id] = { ...rule.defaults }
    return acc
  }, {} as ThresholdConfigMap)
}

export function validateThresholdLevels(levels: ThresholdLevels): string | null {
  const { low, moderate, high, critical } = levels
  const allValid = [low, moderate, high, critical].every(
    (value) => typeof value === 'number' && Number.isFinite(value) && value > 0,
  )

  if (!allValid) {
    return 'All threshold values must be positive numbers.'
  }

  if (!(low < moderate && moderate < high && high < critical)) {
    return 'Thresholds must strictly increase: Low < Moderate < High < Critical.'
  }

  return null
}

function isCustomConfig(
  current: ThresholdLevels,
  defaults: ThresholdLevels,
): boolean {
  return (
    current.low !== defaults.low ||
    current.moderate !== defaults.moderate ||
    current.high !== defaults.high ||
    current.critical !== defaults.critical
  )
}

/**
 * Generates deduplicated alerts strictly from valid retrieved readings.
 * Returns an empty array when snapshot is null or readings are missing/invalid.
 */
export function generateAlertsFromSnapshot(
  snapshot: AirQualitySnapshot | null,
  customThresholds?: ThresholdConfigMap,
): GeneratedAlert[] {
  if (!snapshot) return []

  const alerts: GeneratedAlert[] = []
  const seenKeys = new Set<string>()
  const thresholds = customThresholds ?? getDefaultThresholds()

  for (const location of snapshot.locations) {
    if (!location.timestamp) continue

    const classification: AlertClassification =
      location.dataOrigin === 'station' ? 'station-observed' : 'model-based'
    const classificationLabel =
      classification === 'station-observed'
        ? 'Station-observed alert'
        : 'Model-based alert'

    for (const rule of THRESHOLD_RULE_DEFINITIONS) {
      const { value, unit } = rule.extract(location)

      // Never generate an alert for missing or invalid readings
      if (value === null || !Number.isFinite(value)) continue

      const dedupKey = `${location.id}:${rule.id}:${location.timestamp}`
      if (seenKeys.has(dedupKey)) continue

      const activeLevels = thresholds[rule.id] ?? rule.defaults
      const isCustom = isCustomConfig(activeLevels, rule.defaults)

      let severity: AlertSeverity | null = null
      let thresholdValue = 0

      if (value >= activeLevels.critical) {
        severity = 'Critical'
        thresholdValue = activeLevels.critical
      } else if (value >= activeLevels.high) {
        severity = 'High'
        thresholdValue = activeLevels.high
      } else if (value >= activeLevels.moderate) {
        severity = 'Moderate'
        thresholdValue = activeLevels.moderate
      } else if (value >= activeLevels.low) {
        severity = 'Low'
        thresholdValue = activeLevels.low
      }

      if (!severity) continue

      seenKeys.add(dedupKey)

      const sourceTag = isCustom
        ? 'Custom application threshold'
        : rule.referenceSource

      const thresholdLabel = rule.unitConversionNote && !isCustom
        ? `≥ ${thresholdValue} ${unit} (${sourceTag}, ${rule.unitConversionNote})`
        : `≥ ${thresholdValue} ${unit} (${sourceTag})`

      alerts.push({
        id: dedupKey,
        dedupKey,
        locationId: location.id,
        locationName: location.name,
        parameterId: rule.id,
        parameter: rule.parameter,
        readingValue: value,
        readingUnit: unit,
        thresholdValue,
        thresholdLabel,
        referenceSource: sourceTag,
        isCustomThreshold: isCustom,
        severity,
        severityRank: SEVERITY_ORDER[severity],
        tone: SEVERITY_TONE[severity],
        timestamp: location.timestamp,
        sourceName: location.providerName,
        classification,
        classificationLabel,
        title: `${rule.parameter} — ${severity} level detected`,
        detail: `${rule.parameter} estimate is ${value} ${unit}, crossing the configured ${severity.toLowerCase()} threshold (${thresholdLabel}).`,
      })
    }
  }

  return alerts.sort((a, b) => {
    if (a.severityRank !== b.severityRank) {
      return b.severityRank - a.severityRank
    }
    if (a.timestamp !== b.timestamp) {
      return b.timestamp.localeCompare(a.timestamp)
    }
    return b.readingValue - a.readingValue
  })
}
