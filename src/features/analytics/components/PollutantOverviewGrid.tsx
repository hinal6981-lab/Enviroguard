import { Badge } from '@/components/ui/Badge'
import { cn } from '@/lib/cn'
import { classifyUsAqi } from '@/services/airQuality/aqiScale'
import type { LocationReading } from '@/types/airQuality'
import type { StatusTone } from '@/types/enviroguard'

interface OverviewCardConfig {
  id: string
  code: string
  name: string
  guidelineLabel: string
  warningThreshold: number | null
  extract: (loc: LocationReading) => { value: number | null; unit: string }
  note?: string
}

const OVERVIEW_CARDS: OverviewCardConfig[] = [
  {
    id: 'us-aqi',
    code: 'US AQI',
    name: 'Air Quality Index (Model)',
    guidelineLabel: 'US EPA scale · Open-Meteo us_aqi',
    warningThreshold: 101,
    extract: (loc) => ({ value: loc.aqi, unit: 'US AQI' }),
  },
  {
    id: 'pm25',
    code: 'PM2.5',
    name: 'Fine Particulate Matter',
    guidelineLabel: 'CPCB 24h guideline: 60 µg/m³',
    warningThreshold: 60,
    extract: (loc) => loc.pollutants.pm25,
  },
  {
    id: 'pm10',
    code: 'PM10',
    name: 'Coarse Particulate Matter',
    guidelineLabel: 'CPCB 24h guideline: 100 µg/m³',
    warningThreshold: 100,
    extract: (loc) => loc.pollutants.pm10,
  },
  {
    id: 'no2',
    code: 'NO2',
    name: 'Nitrogen Dioxide',
    guidelineLabel: 'CPCB 24h guideline: 80 µg/m³',
    warningThreshold: 80,
    extract: (loc) => loc.pollutants.no2,
  },
  {
    id: 'so2',
    code: 'SO2',
    name: 'Sulfur Dioxide',
    guidelineLabel: 'CPCB 24h guideline: 80 µg/m³',
    warningThreshold: 80,
    extract: (loc) => loc.pollutants.so2,
  },
  {
    id: 'co',
    code: 'CO',
    name: 'Carbon Monoxide',
    guidelineLabel: 'CPCB 8h: 2000 µg/m³ (2.0 mg/m³)',
    warningThreshold: 2000,
    extract: (loc) => loc.pollutants.co,
    note: 'Reported directly in µg/m³',
  },
  {
    id: 'o3',
    code: 'O3',
    name: 'Ground-Level Ozone',
    guidelineLabel: 'CPCB 8h guideline: 100 µg/m³',
    warningThreshold: 100,
    extract: (loc) => loc.pollutants.o3,
  },
  {
    id: 'humidity',
    code: 'RH',
    name: 'Relative Humidity',
    guidelineLabel: 'Open-Meteo Weather forecast model',
    warningThreshold: null,
    extract: (loc) => ({ value: loc.humidity, unit: loc.humidityUnit }),
  },
]

function computeSelectedMean(
  locations: LocationReading[],
  extract: OverviewCardConfig['extract'],
): { value: number | null; unit: string; count: number } {
  const valid = locations
    .map(extract)
    .filter(
      (item): item is { value: number; unit: string } =>
        item.value !== null && Number.isFinite(item.value),
    )

  if (valid.length === 0) return { value: null, unit: '', count: 0 }

  const sum = valid.reduce((acc, item) => acc + item.value, 0)
  return {
    value: Number((sum / valid.length).toFixed(1)),
    unit: valid[0].unit,
    count: valid.length,
  }
}

interface PollutantOverviewGridProps {
  locations: LocationReading[]
  isLoading: boolean
}

export function PollutantOverviewGrid({
  locations,
  isLoading,
}: PollutantOverviewGridProps) {
  return (
    <section aria-label="Environmental overview metrics">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-ink">
          Environmental Overview (Selected Regions Mean)
        </h2>
        <span className="text-xs text-ink-subtle">
          Modeled estimates across {locations.length} active reference point
          {locations.length === 1 ? '' : 's'}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {OVERVIEW_CARDS.map((card) => {
          const avg = computeSelectedMean(locations, card.extract)
          const hasValue = avg.value !== null

          let tone: StatusTone = 'info'
          let badgeText = isLoading && locations.length === 0 ? 'Loading' : 'Unavailable'

          if (hasValue) {
            if (card.id === 'us-aqi') {
              const cls = classifyUsAqi(avg.value)
              tone = cls.tone
              badgeText = cls.shortLabel
            } else if (card.warningThreshold === null) {
              tone = 'info'
              badgeText = 'Weather Model'
            } else if (avg.value! >= card.warningThreshold) {
              tone = 'moderate'
              badgeText = 'Above Guideline'
            } else {
              tone = 'good'
              badgeText = 'Within Guideline'
            }
          }

          return (
            <article
              key={card.id}
              className="rounded-xl border border-border-subtle bg-surface p-4 sm:p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold tracking-wide text-forest-600">
                    {card.code}
                  </p>
                  <p className="mt-0.5 truncate text-xs font-medium text-ink-muted">
                    {card.name}
                  </p>
                </div>
                <Badge tone={tone}>{badgeText}</Badge>
              </div>

              <p
                className={cn(
                  'mt-3.5 leading-none font-bold tabular-nums',
                  hasValue
                    ? 'text-2xl text-ink-strong sm:text-3xl'
                    : 'text-lg text-ink-muted',
                )}
              >
                {isLoading && locations.length === 0
                  ? '...'
                  : hasValue
                    ? avg.value
                    : 'Data unavailable'}
                {hasValue && card.id !== 'us-aqi' && (
                  <span className="ml-1 text-xs font-medium text-ink-subtle">
                    {avg.unit}
                  </span>
                )}
              </p>

              <div className="mt-2.5 space-y-0.5 text-[11px] text-ink-subtle">
                <p>{card.guidelineLabel}</p>
                {card.note && <p>{card.note}</p>}
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
