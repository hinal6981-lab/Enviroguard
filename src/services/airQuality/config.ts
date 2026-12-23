import type { HistoryRange, MonitoredRegionConfig, TrendMetricKey } from '@/types/airQuality'

export const CACHE_TTL_MS = 10 * 60 * 1000 // 10 minutes
export const DEFAULT_TIMEZONE = 'Asia/Kolkata'

/**
 * Reference coordinates for the four Gujarat regions tracked by EnviroGuard.
 * These are regional reference points used for Open-Meteo atmospheric model
 * queries — NOT physical CPCB/GPCB monitoring station pins.
 */
export const MONITORED_REGIONS: MonitoredRegionConfig[] = [
  {
    id: 'vapi',
    shortName: 'Vapi',
    name: 'Vapi Industrial Area',
    zoneType: 'Chemical & Manufacturing Belt',
    latitude: 20.3893,
    longitude: 72.9106,
    coordinatesKind: 'region-reference',
    note: 'Regional reference coordinate for modeled atmospheric data (not an exact CPCB station pin).',
  },
  {
    id: 'ankleshwar',
    shortName: 'Ankleshwar',
    name: 'Ankleshwar GIDC',
    zoneType: 'Industrial Estate',
    latitude: 21.6264,
    longitude: 73.0152,
    coordinatesKind: 'region-reference',
    note: 'Regional reference coordinate for modeled atmospheric data (not an exact CPCB station pin).',
  },
  {
    id: 'vatva',
    shortName: 'Vatva',
    name: 'Vatva Industrial Estate',
    zoneType: 'Urban Industrial Zone',
    latitude: 22.9577,
    longitude: 72.6256,
    coordinatesKind: 'region-reference',
    note: 'Regional reference coordinate for modeled atmospheric data (not an exact CPCB station pin).',
  },
  {
    id: 'vadodara',
    shortName: 'Vadodara',
    name: 'Vadodara Central',
    zoneType: 'Mixed Urban Monitoring',
    latitude: 22.3072,
    longitude: 73.1812,
    coordinatesKind: 'region-reference',
    note: 'Regional reference coordinate for modeled atmospheric data (not an exact CPCB station pin).',
  },
]

export const OPEN_METEO_AIR_QUALITY_URL =
  'https://air-quality-api.open-meteo.com/v1/air-quality'
export const OPEN_METEO_WEATHER_URL =
  'https://api.open-meteo.com/v1/forecast'

/**
 * Supabase Edge Function names for server-side official station proxies.
 * Private API keys for data.gov.in (CPCB) and OpenAQ v3 must NEVER live in
 * browser code or VITE_ environment variables.
 */
export const FUTURE_PROXY_ENDPOINTS = {
  cpcb: 'sync-cpcb-stations',
  openaq: 'sync-openaq-stations',
} as const

export const HISTORY_RANGE_OPTIONS: Array<{
  value: HistoryRange
  label: string
  pastDays: number
}> = [
  { value: '24h', label: '24 Hours', pastDays: 1 },
  { value: '7d', label: '7 Days', pastDays: 7 },
  { value: '30d', label: '30 Days', pastDays: 30 },
]

export const TREND_METRIC_OPTIONS: Array<{
  value: TrendMetricKey
  label: string
  shortLabel: string
  defaultUnit: string
}> = [
  { value: 'us_aqi', label: 'US AQI (Model)', shortLabel: 'US AQI', defaultUnit: 'US AQI' },
  { value: 'pm2_5', label: 'PM2.5', shortLabel: 'PM2.5', defaultUnit: 'μg/m³' },
  { value: 'pm10', label: 'PM10', shortLabel: 'PM10', defaultUnit: 'μg/m³' },
  { value: 'nitrogen_dioxide', label: 'NO2', shortLabel: 'NO2', defaultUnit: 'μg/m³' },
  { value: 'sulphur_dioxide', label: 'SO2', shortLabel: 'SO2', defaultUnit: 'μg/m³' },
  { value: 'carbon_monoxide', label: 'CO', shortLabel: 'CO', defaultUnit: 'μg/m³' },
  { value: 'ozone', label: 'O3', shortLabel: 'O3', defaultUnit: 'μg/m³' },
]
