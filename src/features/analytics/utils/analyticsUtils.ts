import { formatTimestamp } from '@/services/airQuality/aqiScale'
import { HISTORY_RANGE_OPTIONS } from '@/services/airQuality/config'
import type {
  HistoryRange,
  LocationReading,
  MultiRegionHistorySeries,
  TrendMetricKey,
} from '@/types/airQuality'

export const REGION_SERIES_COLORS: Record<string, string> = {
  vapi: '#315c4a', // forest green
  ankleshwar: '#c97b32', // warm amber
  vatva: '#4e85a2', // slate blue
  vadodara: '#6e9a78', // sage green
}

const FALLBACK_SERIES_PALETTE = [
  '#315c4a',
  '#c97b32',
  '#4e85a2',
  '#6e9a78',
  '#8b5cf6',
  '#d97724',
  '#0f766e',
  '#be123c',
]

export function getRegionSeriesColor(regionId: string, index = 0): string {
  return (
    REGION_SERIES_COLORS[regionId] ??
    FALLBACK_SERIES_PALETTE[index % FALLBACK_SERIES_PALETTE.length]
  )
}

export function extractLocationMetric(
  location: LocationReading,
  metric: TrendMetricKey,
): { value: number | null; unit: string } {
  switch (metric) {
    case 'us_aqi':
      return { value: location.aqi, unit: 'US AQI' }
    case 'pm2_5':
      return { value: location.pollutants.pm25.value, unit: location.pollutants.pm25.unit }
    case 'pm10':
      return { value: location.pollutants.pm10.value, unit: location.pollutants.pm10.unit }
    case 'nitrogen_dioxide':
      return { value: location.pollutants.no2.value, unit: location.pollutants.no2.unit }
    case 'sulphur_dioxide':
      return { value: location.pollutants.so2.value, unit: location.pollutants.so2.unit }
    case 'carbon_monoxide':
      return { value: location.pollutants.co.value, unit: location.pollutants.co.unit }
    case 'ozone':
      return { value: location.pollutants.o3.value, unit: location.pollutants.o3.unit }
  }
}

export function getRangeLabel(range: HistoryRange): string {
  return HISTORY_RANGE_OPTIONS.find((item) => item.value === range)?.label ?? range
}

export interface RegionVariationStats {
  regionId: string
  regionName: string
  shortName: string
  min: number | null
  mean: number | null
  max: number | null
  validCount: number
  missingCount: number
  change: number | null
  changePct: number | null
  firstTimestamp: string | null
  lastTimestamp: string | null
}

export function computeRegionVariationStats(
  series: MultiRegionHistorySeries | null,
  locations: LocationReading[],
  selectedRegionIds: string[],
): RegionVariationStats[] {
  if (!series) return []

  return selectedRegionIds
    .map((regionId) => {
      const loc = locations.find((l) => l.id === regionId)
      const name = loc?.name ?? regionId
      const shortName = loc?.shortName ?? regionId

      let validCount = 0
      let missingCount = 0
      let min: number | null = null
      let max: number | null = null
      let sum = 0
      let firstVal: number | null = null
      let lastVal: number | null = null
      let firstTimestamp: string | null = null
      let lastTimestamp: string | null = null

      for (const point of series.points) {
        const val = point.values[regionId]
        if (val === null || val === undefined || !Number.isFinite(val)) {
          missingCount += 1
          continue
        }

        validCount += 1
        sum += val
        if (min === null || val < min) min = val
        if (max === null || val > max) max = val

        if (firstVal === null) {
          firstVal = val
          firstTimestamp = point.timestamp
        }
        lastVal = val
        lastTimestamp = point.timestamp
      }

      const mean = validCount > 0 ? Number((sum / validCount).toFixed(1)) : null
      const change =
        firstVal !== null && lastVal !== null
          ? Number((lastVal - firstVal).toFixed(1))
          : null
      const changePct =
        firstVal !== null && firstVal > 0 && change !== null
          ? Number(((change / firstVal) * 100).toFixed(1))
          : null

      return {
        regionId,
        regionName: name,
        shortName,
        min,
        mean,
        max,
        validCount,
        missingCount,
        change,
        changePct,
        firstTimestamp,
        lastTimestamp,
      }
    })
}

export interface FactualInsight {
  id: string
  category: 'Peak' | 'Lowest' | 'Trend' | 'Data Quality'
  title: string
  description: string
  basis: string
}

export function generateFactualInsights(options: {
  locations: LocationReading[]
  selectedRegionIds: string[]
  metric: TrendMetricKey
  metricLabel: string
  unit: string
  history: MultiRegionHistorySeries | null
  stats: RegionVariationStats[]
  range: HistoryRange
}): FactualInsight[] {
  const {
    locations,
    selectedRegionIds,
    metric,
    metricLabel,
    unit,
    history,
    stats,
    range,
  } = options

  const insights: FactualInsight[] = []
  const selectedLocations = locations.filter((loc) =>
    selectedRegionIds.includes(loc.id),
  )

  const currentValid = selectedLocations
    .map((loc) => ({
      loc,
      reading: extractLocationMetric(loc, metric),
    }))
    .filter(
      (entry): entry is { loc: LocationReading; reading: { value: number; unit: string } } =>
        entry.reading.value !== null && Number.isFinite(entry.reading.value),
    )

  if (currentValid.length === 0) {
    return [
      {
        id: 'no-current-data',
        category: 'Data Quality',
        title: `No ${metricLabel} insight available`,
        description:
          'Current modeled readings are unavailable for the selected regions, so comparative insights cannot be generated.',
        basis: `Selection: ${selectedRegionIds.length} region(s)`,
      },
    ]
  }

  const sortedCurrent = [...currentValid].sort(
    (a, b) => b.reading.value - a.reading.value,
  )
  const highest = sortedCurrent[0]
  const lowest = sortedCurrent[sortedCurrent.length - 1]
  const activeUnit = highest.reading.unit || unit

  if (currentValid.length >= 2 && highest.reading.value !== lowest.reading.value) {
    const spread = Number((highest.reading.value - lowest.reading.value).toFixed(1))
    insights.push({
      id: 'current-highest',
      category: 'Peak',
      title: `${highest.loc.shortName} has the highest current ${metricLabel} estimate`,
      description: `${highest.loc.name} is at ${highest.reading.value} ${activeUnit}, which is ${spread} ${activeUnit} higher than ${lowest.loc.name} (${lowest.reading.value} ${activeUnit}).`,
      basis: `${highest.loc.providerName} · ${formatTimestamp(highest.loc.timestamp)}`,
    })

    insights.push({
      id: 'current-lowest',
      category: 'Lowest',
      title: `${lowest.loc.shortName} has comparatively lower ${metricLabel} estimates`,
      description: `Among the ${currentValid.length} selected regional reference points with valid data, ${lowest.loc.name} records the lowest reading at ${lowest.reading.value} ${activeUnit}.`,
      basis: `${lowest.loc.providerName} · ${formatTimestamp(lowest.loc.timestamp)}`,
    })
  } else {
    insights.push({
      id: 'single-region',
      category: 'Peak',
      title: `${highest.loc.shortName} current ${metricLabel} estimate`,
      description: `${highest.loc.name} currently reports ${highest.reading.value} ${activeUnit}. Select additional regions to compare locations side-by-side.`,
      basis: `${highest.loc.providerName} · ${formatTimestamp(highest.loc.timestamp)}`,
    })
  }

  const rangeLabel = getRangeLabel(range)
  const trendCandidates = stats.filter(
    (s) => s.change !== null && s.firstTimestamp && s.lastTimestamp,
  )

  if (trendCandidates.length > 0 && history) {
    const biggestSwing = [...trendCandidates].sort(
      (a, b) => Math.abs(b.change ?? 0) - Math.abs(a.change ?? 0),
    )[0]

    const delta = biggestSwing.change ?? 0
    const direction =
      delta > 0 ? 'increased' : delta < 0 ? 'decreased' : 'remained unchanged'
    const absDelta = Math.abs(delta)
    const pctText =
      biggestSwing.changePct !== null && delta !== 0
        ? ` (${biggestSwing.changePct > 0 ? '+' : ''}${biggestSwing.changePct}%)`
        : ''

    insights.push({
      id: 'period-trend',
      category: 'Trend',
      title: `${biggestSwing.shortName} ${metricLabel} ${direction} over the last ${rangeLabel}`,
      description:
        delta === 0
          ? `Start and end readings for ${biggestSwing.regionName} are identical across the ${rangeLabel} window.`
          : `${biggestSwing.regionName} changed by ${delta > 0 ? '+' : '-'}${absDelta} ${history.unit}${pctText} between ${formatTimestamp(biggestSwing.firstTimestamp)} and ${formatTimestamp(biggestSwing.lastTimestamp)}.`,
      basis: `${history.providerName} · ${rangeLabel} hourly history`,
    })
  }

  const totalMissing = stats.reduce((acc, s) => acc + s.missingCount, 0)
  if (totalMissing > 0 && history) {
    insights.push({
      id: 'missing-samples',
      category: 'Data Quality',
      title: `${totalMissing} missing historical sample${totalMissing === 1 ? '' : 's'} detected`,
      description:
        'Missing timestamps are preserved as empty gaps in charts and CSV exports rather than being replaced with zeros or estimated values.',
      basis: `${history.providerName} · ${rangeLabel} window`,
    })
  }

  return insights
}

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return ''
  const str = String(value)
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export function buildAnalyticsCsv(options: {
  series: MultiRegionHistorySeries
  locations: LocationReading[]
  selectedRegionIds: string[]
}): string {
  const { series, locations, selectedRegionIds } = options
  const activeRegions = selectedRegionIds
    .map((id) => locations.find((l) => l.id === id))
    .filter((loc): loc is LocationReading => Boolean(loc))

  const lines: string[] = [
    '# EnviroGuard Environmental Analytics Report',
    `# Data Provider: ${series.providerName}`,
    '# Data Origin: Modeled atmospheric estimates (NOT physical CPCB/GPCB station observations)',
    `# Metric: ${series.metricLabel} (${series.unit})`,
    `# Reporting Period: ${getRangeLabel(series.range)}`,
    `# Generated At: ${new Date().toISOString()}`,
    `# Regions Included: ${activeRegions.map((r) => `${r.name} (${r.latitude}N, ${r.longitude}E)`).join('; ')}`,
    '# Note: Blank cells indicate missing values from the upstream provider (never zero-filled).',
    '',
  ]

  const header = [
    'timestamp_ist',
    ...activeRegions.map((r) => `${r.shortName.toLowerCase()}_${series.metric}_${series.unit.replace(/\s+/g, '_')}`),
  ]
  lines.push(header.map(escapeCsvCell).join(','))

  for (const point of series.points) {
    const row = [
      point.timestamp,
      ...activeRegions.map((r) => {
        const val = point.values[r.id]
        return val === null || val === undefined ? '' : val
      }),
    ]
    lines.push(row.map(escapeCsvCell).join(','))
  }

  return lines.join('\r\n')
}

export function downloadCsvFile(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
