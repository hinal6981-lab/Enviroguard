import type { FreshnessStatus } from '@/types/airQuality'
import type { StatusTone } from '@/types/enviroguard'

export interface AqiClassification {
  category: string
  shortLabel: string
  tone: StatusTone
  markerColor: string
}

/**
 * Classifies a US EPA AQI value already returned by Open-Meteo (`us_aqi`).
 * EnviroGuard does NOT compute AQI manually from raw pollutant concentrations.
 */
export function classifyUsAqi(aqi: number | null): AqiClassification {
  if (aqi === null || Number.isNaN(aqi)) {
    return {
      category: 'Not available',
      shortLabel: 'N/A',
      tone: 'info',
      markerColor: '#64748b',
    }
  }

  if (aqi <= 50) {
    return {
      category: 'Good',
      shortLabel: 'Good',
      tone: 'good',
      markerColor: '#3d6e4c',
    }
  }

  if (aqi <= 100) {
    return {
      category: 'Moderate',
      shortLabel: 'Moderate',
      tone: 'moderate',
      markerColor: '#d6a04c',
    }
  }

  if (aqi <= 150) {
    return {
      category: 'Unhealthy for Sensitive Groups',
      shortLabel: 'Sensitive',
      tone: 'moderate',
      markerColor: '#d97724',
    }
  }

  if (aqi <= 200) {
    return {
      category: 'Unhealthy',
      shortLabel: 'Unhealthy',
      tone: 'danger',
      markerColor: '#cf4e3f',
    }
  }

  if (aqi <= 300) {
    return {
      category: 'Very Unhealthy',
      shortLabel: 'Very Unhealthy',
      tone: 'danger',
      markerColor: '#8b2f52',
    }
  }

  return {
    category: 'Hazardous',
    shortLabel: 'Hazardous',
    tone: 'danger',
    markerColor: '#5b1e31',
  }
}

export const US_AQI_LEGEND_ITEMS = [
  { label: 'Good (0–50)', color: '#3d6e4c' },
  { label: 'Moderate (51–100)', color: '#d6a04c' },
  { label: 'Sensitive (101–150)', color: '#d97724' },
  { label: 'Unhealthy (151–200)', color: '#cf4e3f' },
  { label: 'Very Unhealthy (201+)', color: '#8b2f52' },
] as const

/**
 * Determines freshness of an ISO timestamp (interpreting bare local timestamps
 * returned with `timezone=Asia/Kolkata` as IST `+05:30`).
 */
export function parseIstTimestamp(timestamp: string | null): Date | null {
  if (!timestamp) return null
  const hasOffset = /[zZ]|[+-]\d{2}:\d{2}$/.test(timestamp)
  const normalized = hasOffset ? timestamp : `${timestamp}:00+05:30`
  const fixed = normalized.replace(':00:00+05:30', ':00+05:30')
  const parsed = new Date(
    timestamp.length === 16 && !hasOffset ? `${timestamp}:00+05:30` : fixed,
  )
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

export function computeFreshness(timestamp: string | null): FreshnessStatus {
  const date = parseIstTimestamp(timestamp)
  if (!date) return 'unavailable'

  const ageHours = (Date.now() - date.getTime()) / (1000 * 60 * 60)
  if (ageHours <= 2) return 'live'
  if (ageHours <= 24) return 'delayed'
  return 'historical'
}

export function formatFreshnessLabel(status: FreshnessStatus): string {
  switch (status) {
    case 'live':
      return 'Live (Model)'
    case 'delayed':
      return 'Delayed'
    case 'historical':
      return 'Historical'
    case 'unavailable':
      return 'Unavailable'
  }
}

export function formatTimestamp(timestamp: string | null): string {
  const date = parseIstTimestamp(timestamp)
  if (!date) return 'Not available'

  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  }).format(date) + ' IST'
}

export function formatChartLabel(timestamp: string, range: '24h' | '7d' | '30d'): string {
  const date = parseIstTimestamp(timestamp)
  if (!date) return timestamp

  if (range === '24h') {
    return new Intl.DateTimeFormat('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Kolkata',
    }).format(date)
  }

  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    timeZone: 'Asia/Kolkata',
  }).format(date)
}
