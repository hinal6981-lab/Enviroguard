import type { StatusTone } from '@/types/enviroguard'

export type AirQualityProviderId = 'open-meteo' | 'cpcb-proxy' | 'openaq-proxy'

export type DataOrigin = 'modeled' | 'station'

export type CoordinatesKind = 'region-reference' | 'station'

export type FreshnessStatus = 'live' | 'delayed' | 'historical' | 'unavailable'

export type AqiStandard = 'US_EPA' | 'CPCB_NAQI' | 'EU_EAQI' | null

export type HistoryRange = '24h' | '7d' | '30d'

export type TrendMetricKey =
  | 'us_aqi'
  | 'pm2_5'
  | 'pm10'
  | 'nitrogen_dioxide'
  | 'sulphur_dioxide'
  | 'carbon_monoxide'
  | 'ozone'

export interface MonitoredRegionConfig {
  id: string
  shortName: string
  name: string
  zoneType: string
  latitude: number
  longitude: number
  coordinatesKind: CoordinatesKind
  note: string
}

export interface PollutantMeasurement {
  value: number | null
  unit: string
  timestamp: string | null
}

export interface NormalizedPollutants {
  pm25: PollutantMeasurement
  pm10: PollutantMeasurement
  no2: PollutantMeasurement
  so2: PollutantMeasurement
  co: PollutantMeasurement
  o3: PollutantMeasurement
}

export interface LocationReading {
  id: string
  shortName: string
  name: string
  zoneType: string
  latitude: number
  longitude: number
  coordinatesKind: CoordinatesKind
  providerId: AirQualityProviderId
  providerName: string
  dataOrigin: DataOrigin
  aqi: number | null
  aqiStandard: AqiStandard
  aqiCategory: string
  aqiTone: StatusTone
  humidity: number | null
  humidityUnit: string
  humidityTimestamp: string | null
  pollutants: NormalizedPollutants
  timestamp: string | null
  freshness: FreshnessStatus
  note: string
}

export interface AirQualitySnapshot {
  providerId: AirQualityProviderId
  providerName: string
  providerUrl: string
  dataOrigin: DataOrigin
  isPhysicalStationData: boolean
  stationCount: number | null
  fetchedAt: string
  latestMeasurementAt: string | null
  freshness: FreshnessStatus
  averageAqi: number | null
  aqiStandard: AqiStandard
  averagePm25: number | null
  pm25Unit: string
  averageHumidity: number | null
  humidityUnit: string
  locations: LocationReading[]
  fromCache: boolean
  limitationsNote: string
}

export interface HistoricalPoint {
  timestamp: string
  label: string
  value: number | null
}

export interface HistoricalSeries {
  providerId: AirQualityProviderId
  providerName: string
  dataOrigin: DataOrigin
  locationId: string
  locationName: string
  metric: TrendMetricKey
  metricLabel: string
  unit: string
  range: HistoryRange
  fetchedAt: string
  fromCache: boolean
  points: HistoricalPoint[]
}

export interface MultiRegionHistoryPoint {
  timestamp: string
  label: string
  values: Record<string, number | null>
}

export interface MultiRegionHistorySeries {
  providerId: AirQualityProviderId
  providerName: string
  dataOrigin: DataOrigin
  metric: TrendMetricKey
  metricLabel: string
  unit: string
  range: HistoryRange
  fetchedAt: string
  fromCache: boolean
  regionIds: string[]
  points: MultiRegionHistoryPoint[]
}
