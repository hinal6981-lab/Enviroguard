import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  Bookmark,
  Compass,
  Factory,
  Loader2,
  MapPin,
  Radio,
  RefreshCw,
  Search,
  Wind,
  X,
} from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import type { GlobalSearchTarget } from '@/app/layouts/GlobalLocationSearchModal'
import { Badge } from '@/components/ui/Badge'
import { PageHeader } from '@/components/ui/PageHeader'
import { Panel } from '@/components/ui/Panel'
import { StatCard } from '@/components/ui/StatCard'
import { IndiaAirQualityMap } from '@/features/map/components/IndiaAirQualityMap'
import { useAirQualitySnapshot } from '@/hooks/useAirQuality'
import { useOfficialStations } from '@/hooks/useOfficialStations'
import { useTrackedLocations } from '@/hooks/useTrackedLocations'
import { cn } from '@/lib/cn'
import { getLocationModelReading } from '@/services/airQuality/airQualityService'
import {
  classifyUsAqi,
  formatFreshnessLabel,
  formatTimestamp,
  US_AQI_LEGEND_ITEMS,
} from '@/services/airQuality/aqiScale'
import {
  haversineKm,
  INDIA_STATES_AND_UTS,
} from '@/services/geocoding/indiaRegions'
import {
  searchIndiaLocations,
  type IndiaPlaceResult,
} from '@/services/geocoding/openMeteoGeocoding'
import type { LocationReading } from '@/types/airQuality'

type FilterCategory = 'all' | 'good' | 'moderate' | 'sensitive' | 'unhealthy'

const FILTER_OPTIONS: Array<{ value: FilterCategory; label: string }> = [
  { value: 'all', label: 'All Levels' },
  { value: 'good', label: 'Good (0–50)' },
  { value: 'moderate', label: 'Moderate (51–100)' },
  { value: 'sensitive', label: 'Sensitive (101–150)' },
  { value: 'unhealthy', label: 'Unhealthy (151+)' },
]

function matchesFilter(aqi: number | null, filter: FilterCategory): boolean {
  if (filter === 'all') return true
  if (aqi === null) return false
  if (filter === 'good') return aqi <= 50
  if (filter === 'moderate') return aqi >= 51 && aqi <= 100
  if (filter === 'sensitive') return aqi >= 101 && aqi <= 150
  return aqi >= 151
}

function formatMetric(value: number | null, unit: string): string {
  return value === null ? 'Not available' : `${value} ${unit}`
}

export function PollutionMapPage() {
  const [selectedState, setSelectedState] = useState<string>('all')
  const { data, isLoading, isRefreshing, error, refresh } =
    useAirQualitySnapshot()
  const officialState = useOfficialStations(selectedState)
  const {
    locations: trackedLocations,
    isSyncedWithAccount,
    isLoadingSync,
    addLocation,
    removeLocation,
  } = useTrackedLocations()

  const [searchQuery, setSearchQuery] = useState('')
  const [geoResults, setGeoResults] = useState<IndiaPlaceResult[]>([])
  const [isSearchingGeo, setIsSearchingGeo] = useState(false)
  const [geoError, setGeoError] = useState<string | null>(null)
  const [searchedPlace, setSearchedPlace] = useState<IndiaPlaceResult | null>(null)
  const [searchedModelReading, setSearchedModelReading] =
    useState<LocationReading | null>(null)
  const [isLoadingSearchedModel, setIsLoadingSearchedModel] = useState(false)

  const [categoryFilter, setCategoryFilter] = useState<FilterCategory>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [showModelPoints, setShowModelPoints] = useState(true)
  const [showOfficialStations, setShowOfficialStations] = useState(true)

  useEffect(() => {
    const trimmed = searchQuery.trim()
    if (trimmed.length < 2) {
      return
    }
    if (searchedPlace && searchQuery === searchedPlace.label) {
      return
    }

    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      setIsSearchingGeo(true)
      setGeoError(null)
      searchIndiaLocations(trimmed, controller.signal)
        .then((results) => {
          if (!controller.signal.aborted) {
            setGeoResults(results)
          }
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return
          setGeoError(
            err instanceof Error ? err.message : 'Unable to search locations.',
          )
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setIsSearchingGeo(false)
          }
        })
    }, 300)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [searchQuery, searchedPlace])

  const handleSelectIndiaPlace = useCallback(async (place: IndiaPlaceResult) => {
    setSearchedPlace(place)
    setGeoResults([])
    setSearchQuery(place.label)
    setSelectedId(place.id)
    setIsLoadingSearchedModel(true)

    try {
      const reading = await getLocationModelReading({
        id: place.id,
        name: place.name,
        state: place.state,
        latitude: place.latitude,
        longitude: place.longitude,
      })
      setSearchedModelReading(reading)
    } catch {
      setSearchedModelReading(null)
    } finally {
      setIsLoadingSearchedModel(false)
    }
  }, [])

  const routerLocation = useLocation()
  const navigate = useNavigate()
  const handledNavKeyRef = useRef<string | null>(null)

  useEffect(() => {
    const routeState = routerLocation.state as {
      selectedSearchTarget?: GlobalSearchTarget
    } | null
    const target = routeState?.selectedSearchTarget
    if (!target || handledNavKeyRef.current === routerLocation.key) return

    handledNavKeyRef.current = routerLocation.key

    void Promise.resolve().then(() => {
      if (target.kind === 'station') {
        setShowOfficialStations(true)
        setSelectedState('all')
        setSearchedPlace(null)
        setSearchedModelReading(null)
        setSearchQuery(target.label)
        setGeoResults([])
        setSelectedId(target.stationId)
      } else {
        setShowModelPoints(true)
        setCategoryFilter('all')
        void handleSelectIndiaPlace(target.place)
      }

      navigate(routerLocation.pathname, { replace: true, state: null })
    })
  }, [
    handleSelectIndiaPlace,
    navigate,
    routerLocation.key,
    routerLocation.pathname,
    routerLocation.state,
  ])

  const clearSearchedPlace = () => {
    setSearchedPlace(null)
    setSearchedModelReading(null)
    setSearchQuery('')
    setGeoResults([])
    setSelectedId(null)
  }

  const allModelLocations = useMemo(() => {
    return searchedModelReading ? [searchedModelReading] : []
  }, [searchedModelReading])

  const filteredLocations = useMemo(() => {
    if (!showModelPoints) return []
    return allModelLocations.filter((location) =>
      matchesFilter(location.aqi, categoryFilter),
    )
  }, [allModelLocations, categoryFilter, showModelPoints])

  const filteredOfficialStations = useMemo(() => {
    if (!showOfficialStations) return []
    const query = searchQuery.trim().toLowerCase()
    const hasSelectedStation =
      Boolean(selectedId) &&
      officialState.stations.some((station) => station.id === selectedId)
    if (!query || searchedPlace || hasSelectedStation) {
      return officialState.stations
    }
    return officialState.stations.filter(
      (station) =>
        station.name.toLowerCase().includes(query) ||
        station.city.toLowerCase().includes(query) ||
        station.state.toLowerCase().includes(query) ||
        station.providerLabel.toLowerCase().includes(query),
    )
  }, [
    officialState.stations,
    searchQuery,
    searchedPlace,
    selectedId,
    showOfficialStations,
  ])

  const nearbyOfficialStations = useMemo(() => {
    if (!searchedPlace) return []
    return officialState.stations
      .map((station) => ({
        station,
        distanceKm: haversineKm(
          searchedPlace.latitude,
          searchedPlace.longitude,
          station.latitude,
          station.longitude,
        ),
      }))
      .filter((entry) => entry.distanceKm <= 50)
      .sort((a, b) => a.distanceKm - b.distanceKm)
  }, [searchedPlace, officialState.stations])

  const activeLocation =
    filteredLocations.find((loc) => loc.id === selectedId) ??
    (filteredOfficialStations.some((s) => s.id === selectedId)
      ? null
      : (filteredLocations[0] ?? null))

  const activeOfficialStation = filteredOfficialStations.find(
    (s) => s.id === selectedId,
  )

  const unhealthyCount = allModelLocations.filter(
    (l) => l.aqi !== null && l.aqi >= 151,
  ).length

  const handleRefreshAll = () => {
    refresh()
    officialState.refresh()
  }

  return (
    <div className="space-y-5 lg:space-y-6">
      <PageHeader
        title="Pollution Map"
        description="Search any Indian city or Union Territory, inspect verified government stations where synced, and compare Open-Meteo / CAMS model estimates."
        action={
          <button
            type="button"
            onClick={handleRefreshAll}
            disabled={isLoading || isRefreshing}
            className="inline-flex items-center gap-2 rounded-lg border border-border-input bg-surface px-3.5 py-2 text-xs font-semibold text-ink-secondary transition-colors hover:bg-surface-muted disabled:opacity-60"
          >
            <RefreshCw
              size={14}
              aria-hidden="true"
              className={cn(isRefreshing && 'animate-spin')}
            />
            <span>{isRefreshing ? 'Refreshing...' : 'Refresh Data'}</span>
          </button>
        }
      />

      <section
        aria-label="Map summary metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label="Explored Model Locations"
          value={String(allModelLocations.length)}
          badgeLabel="Open-Meteo"
          detail={
            searchedPlace
              ? `${searchedPlace.name} (${searchedPlace.state})`
              : 'Search any Indian city above'
          }
          icon={MapPin}
          tone="good"
        />
        <StatCard
          label="Verified Official Stations"
          value={
            officialState.isLoading
              ? '...'
              : String(officialState.stations.length)
          }
          badgeLabel={
            officialState.stations.length > 0
              ? selectedState === 'all'
                ? 'All India'
                : selectedState
              : 'Awaiting Proxy Sync'
          }
          detail="Government-operated (CPCB / OpenAQ)"
          icon={Radio}
          tone={officialState.stations.length > 0 ? 'good' : 'info'}
        />
        <StatCard
          label="Average US AQI (Model)"
          value={
            data?.averageAqi !== null && data?.averageAqi !== undefined
              ? String(data.averageAqi)
              : 'N/A'
          }
          badgeLabel={
            data?.averageAqi !== null && data?.averageAqi !== undefined
              ? classifyUsAqi(data.averageAqi).shortLabel
              : 'Pending'
          }
          detail={`${unhealthyCount} model point(s) above US AQI 151`}
          icon={Wind}
          tone={
            data?.averageAqi !== null && data?.averageAqi !== undefined
              ? classifyUsAqi(data.averageAqi).tone
              : 'info'
          }
        />
        <StatCard
          label="Model Data Freshness"
          value={
            data
              ? formatFreshnessLabel(data.freshness)
              : isLoading
                ? '...'
                : 'N/A'
          }
          badgeLabel={data?.fromCache ? 'Cached (10m)' : 'Open-Meteo'}
          detail={data ? 'Open-Meteo / CAMS atmospheric model' : 'Awaiting response'}
          icon={Compass}
          tone="info"
        />
      </section>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-status-danger-dot/30 bg-status-danger-bg px-4 py-3 text-xs text-status-danger-text"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <AlertCircle size={16} aria-hidden="true" />
            {error}
          </span>
          <button
            type="button"
            onClick={refresh}
            className="rounded-md bg-surface px-3 py-1 font-semibold text-status-danger-text hover:bg-canvas"
          >
            Retry
          </button>
        </div>
      )}

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(340px,1fr)]">
        <Panel
          title="India Air Quality Map"
          subtitle="Powered by Leaflet & OpenStreetMap (public tiles — plan dedicated tile provider for production)"
          action={
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="rounded-lg border border-border-input bg-surface px-2.5 py-1 text-xs font-medium text-ink-secondary hover:bg-surface-muted"
            >
              Reset view
            </button>
          }
        >
          <div className="mt-4 flex flex-wrap items-center gap-2 border-b border-border-muted pb-3">
            <span className="text-xs font-semibold text-ink-muted">Layers:</span>
            <button
              type="button"
              onClick={() => setShowModelPoints((prev) => !prev)}
              aria-pressed={showModelPoints}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors',
                showModelPoints
                  ? 'border-status-info-dot/40 bg-status-info-bg text-status-info-text'
                  : 'border-border-input bg-surface text-ink-muted',
              )}
            >
              <span className="h-2.5 w-2.5 rounded-full bg-status-info-dot" aria-hidden="true" />
              Model Reference Points ({allModelLocations.length})
            </button>
            <button
              type="button"
              onClick={() => setShowOfficialStations((prev) => !prev)}
              aria-pressed={showOfficialStations}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors',
                showOfficialStations
                  ? 'border-forest-600/35 bg-sage-50 text-forest-700'
                  : 'border-border-input bg-surface text-ink-muted',
              )}
            >
              <span
                className="h-2.5 w-2.5 rotate-45 rounded-[2px] bg-forest-600"
                aria-hidden="true"
              />
              Official Stations ({officialState.stations.length})
            </button>

            <div className="ml-auto flex items-center gap-2">
              <label
                htmlFor="map-state-filter"
                className="text-xs font-semibold text-ink-muted"
              >
                State/UT:
              </label>
              <select
                id="map-state-filter"
                value={selectedState}
                onChange={(event) => {
                  setSelectedState(event.target.value)
                  setSelectedId(null)
                }}
                className="rounded-lg border border-border-input bg-canvas px-2.5 py-1 text-xs font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-forest-600"
              >
                <option value="all">All India (States &amp; UTs)</option>
                {INDIA_STATES_AND_UTS.map((stateName) => (
                  <option key={stateName} value={stateName}>
                    {stateName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="relative flex-1 sm:max-w-sm">
              <Search
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute top-2.5 left-3 text-ink-subtle"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => {
                  const next = event.target.value
                  setSearchQuery(next)
                  if (next.trim().length < 2) {
                    setGeoResults([])
                    setGeoError(null)
                    setIsSearchingGeo(false)
                  }
                  if (searchedPlace && next !== searchedPlace.label) {
                    setSearchedPlace(null)
                  }
                }}
                placeholder="Search any city or town in India..."
                aria-label="Search any city or town in India"
                className="w-full rounded-lg border border-border-input bg-canvas py-2 pr-8 pl-9 text-xs text-ink placeholder:text-ink-subtle focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-forest-600"
              />
              {(isSearchingGeo || isLoadingSearchedModel) && (
                <Loader2
                  size={14}
                  aria-hidden="true"
                  className="absolute top-2.5 right-2.5 animate-spin text-forest-600"
                />
              )}
              {searchedPlace && !isLoadingSearchedModel && (
                <button
                  type="button"
                  onClick={clearSearchedPlace}
                  aria-label="Clear searched location"
                  className="absolute top-2 right-2 rounded p-0.5 text-ink-subtle hover:bg-surface-muted hover:text-ink"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              )}

              {geoResults.length > 0 && !searchedPlace && (
                <ul
                  role="listbox"
                  aria-label="Indian location search results"
                  className="absolute right-0 left-0 z-30 mt-1 max-h-56 overflow-y-auto rounded-xl border border-border-subtle bg-surface p-1 shadow-lg"
                >
                  {geoResults.map((place) => (
                    <li key={place.id}>
                      <button
                        type="button"
                        onClick={() => void handleSelectIndiaPlace(place)}
                        className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs hover:bg-sage-50"
                      >
                        <span className="font-semibold text-ink">{place.name}</span>
                        <span className="truncate text-[11px] text-ink-subtle">
                          {place.state}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {geoError && (
                <p className="mt-1 text-[11px] text-status-danger-text">{geoError}</p>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter model points by AQI category">
              {FILTER_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setCategoryFilter(option.value)}
                  className={cn(
                    'rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors',
                    categoryFilter === option.value
                      ? 'bg-forest-600 text-surface'
                      : 'bg-surface-muted text-ink-muted hover:bg-sage-50 hover:text-forest-600',
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {searchedPlace && (
            <div className="mt-3 rounded-lg border border-border-muted bg-canvas px-3.5 py-2.5 text-xs text-ink-secondary">
              <span className="font-semibold text-ink-strong">
                {searchedPlace.label}:
              </span>{' '}
              {nearbyOfficialStations.length > 0 ? (
                <span className="text-status-good-text font-medium">
                  {nearbyOfficialStations.length} verified official station(s)
                  found within 50 km.
                </span>
              ) : (
                <span>
                  No verified official monitoring station data available within
                  50 km — showing Open-Meteo / CAMS modeled estimate below.
                </span>
              )}
            </div>
          )}

          <div className="mt-4">
            {isLoading && !data ? (
              <div className="flex h-[380px] items-center justify-center rounded-xl border border-border-subtle bg-surface-muted text-xs text-ink-subtle sm:h-[460px]">
                Loading regional air-quality map data...
              </div>
            ) : (
              <IndiaAirQualityMap
                locations={filteredLocations}
                officialStations={filteredOfficialStations}
                selectedLocationId={selectedId}
                focusCoordinates={
                  searchedPlace
                    ? {
                        latitude: searchedPlace.latitude,
                        longitude: searchedPlace.longitude,
                      }
                    : null
                }
                onSelectLocation={setSelectedId}
              />
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-subtle">
            <div className="flex flex-wrap items-center gap-3">
              {US_AQI_LEGEND_ITEMS.map((item) => (
                <span key={item.label} className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.label}
                </span>
              ))}
              <span className="inline-flex items-center gap-1.5 font-medium text-forest-700">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rotate-45 rounded-[2px] bg-forest-600"
                />
                Official Station Pin
              </span>
            </div>
            <span>US EPA AQI classification (model circles)</span>
          </div>
        </Panel>

        <Panel
          title="Location Inspector"
          subtitle="Click a marker or list item to inspect details"
        >
          {activeOfficialStation ? (
            <div className="mt-4 rounded-xl border border-forest-600/25 bg-sage-50/50 p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-ink-strong">
                    {activeOfficialStation.name}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-subtle">
                    {activeOfficialStation.city}, {activeOfficialStation.state}
                  </p>
                </div>
                <Badge tone="good">Official Station</Badge>
              </div>

              <p className="mt-2 text-[11px] font-medium text-forest-700">
                {activeOfficialStation.providerLabel} ·{' '}
                {activeOfficialStation.latitude.toFixed(4)}° N,{' '}
                {activeOfficialStation.longitude.toFixed(4)}° E
              </p>

              <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                {activeOfficialStation.measurements.length === 0 ? (
                  <p className="col-span-2 text-ink-subtle">
                    No station-observed measurements persisted yet.
                  </p>
                ) : (
                  activeOfficialStation.measurements.map((m) => (
                    <div key={m.pollutant}>
                      <dt className="text-ink-subtle uppercase">
                        {m.pollutant.replace('_', '.')}
                      </dt>
                      <dd className="mt-0.5 font-semibold text-ink tabular-nums">
                        {formatMetric(m.value, m.unit)}
                      </dd>
                    </div>
                  ))
                )}
              </dl>

              <div className="mt-4 border-t border-border-muted pt-3 text-[11px] text-ink-subtle">
                <p>
                  Freshness: {formatFreshnessLabel(activeOfficialStation.freshness)}
                </p>
                <p>
                  Observed: {formatTimestamp(activeOfficialStation.latestMeasuredAt)}
                </p>
              </div>
            </div>
          ) : activeLocation ? (
            <div className="mt-4 rounded-xl border border-border-muted bg-canvas p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-ink-strong">
                    {activeLocation.name}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-subtle">
                    {activeLocation.zoneType}
                  </p>
                </div>
                <Badge tone={activeLocation.aqiTone}>
                  {classifyUsAqi(activeLocation.aqi).shortLabel}
                </Badge>
              </div>

              <p className="mt-2 text-[11px] font-medium text-status-info-text">
                Modeled regional reference point ({activeLocation.latitude.toFixed(4)}° N,{' '}
                {activeLocation.longitude.toFixed(4)}° E)
              </p>

              <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2.5 text-xs">
                <div>
                  <dt className="text-ink-subtle">US AQI</dt>
                  <dd className="mt-0.5 text-lg font-bold text-ink-strong tabular-nums">
                    {activeLocation.aqi ?? 'N/A'}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-subtle">Humidity</dt>
                  <dd className="mt-0.5 text-lg font-bold text-ink-strong tabular-nums">
                    {activeLocation.humidity !== null
                      ? `${activeLocation.humidity}${activeLocation.humidityUnit}`
                      : 'N/A'}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-subtle">PM2.5</dt>
                  <dd className="mt-0.5 font-semibold text-ink tabular-nums">
                    {formatMetric(
                      activeLocation.pollutants.pm25.value,
                      activeLocation.pollutants.pm25.unit,
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-subtle">PM10</dt>
                  <dd className="mt-0.5 font-semibold text-ink tabular-nums">
                    {formatMetric(
                      activeLocation.pollutants.pm10.value,
                      activeLocation.pollutants.pm10.unit,
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-subtle">NO2</dt>
                  <dd className="mt-0.5 font-semibold text-ink tabular-nums">
                    {formatMetric(
                      activeLocation.pollutants.no2.value,
                      activeLocation.pollutants.no2.unit,
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-subtle">SO2</dt>
                  <dd className="mt-0.5 font-semibold text-ink tabular-nums">
                    {formatMetric(
                      activeLocation.pollutants.so2.value,
                      activeLocation.pollutants.so2.unit,
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-subtle">CO</dt>
                  <dd className="mt-0.5 font-semibold text-ink tabular-nums">
                    {formatMetric(
                      activeLocation.pollutants.co.value,
                      activeLocation.pollutants.co.unit,
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-subtle">O3</dt>
                  <dd className="mt-0.5 font-semibold text-ink tabular-nums">
                    {formatMetric(
                      activeLocation.pollutants.o3.value,
                      activeLocation.pollutants.o3.unit,
                    )}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 border-t border-border-muted pt-3 text-[11px] text-ink-subtle">
                <p>Source: {activeLocation.providerName}</p>
                <p>Timestamp: {formatTimestamp(activeLocation.timestamp)}</p>
              </div>

              {searchedPlace && searchedPlace.id === activeLocation.id && (
                <div className="mt-3 border-t border-border-muted pt-3">
                  {isSyncedWithAccount ? (
                    (() => {
                      const isSaved = trackedLocations.some(
                        (loc) => loc.id === searchedPlace.id,
                      )
                      return (
                        <button
                          type="button"
                          disabled={isLoadingSync}
                          onClick={() =>
                            isSaved
                              ? removeLocation(searchedPlace.id)
                              : addLocation(searchedPlace)
                          }
                          className={cn(
                            'inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-50',
                            isSaved
                              ? 'border border-border-input bg-surface text-ink-secondary hover:bg-surface-muted'
                              : 'bg-forest-600 text-surface hover:bg-forest-700',
                          )}
                        >
                          <Bookmark size={13} aria-hidden="true" />
                          {isSaved
                            ? 'Saved in Tracked Locations (Remove)'
                            : 'Save to Tracked Locations'}
                        </button>
                      )
                    })()
                  ) : (
                    <Link
                      to="/login"
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-border-input bg-surface px-3 py-2 text-xs font-semibold text-forest-600 transition-colors hover:bg-sage-50"
                    >
                      <Bookmark size={13} aria-hidden="true" />
                      Sign in to save this location
                    </Link>
                  )}
                </div>
              )}
            </div>
          ) : searchedPlace ? (
            <div className="mt-4 rounded-xl border border-border-muted bg-canvas p-4 text-xs">
              <p className="text-sm font-bold text-ink-strong">
                {searchedPlace.name}, {searchedPlace.state}
              </p>
              <p className="mt-1 text-[11px] text-ink-subtle tabular-nums">
                {searchedPlace.latitude.toFixed(4)}° N,{' '}
                {searchedPlace.longitude.toFixed(4)}° E
              </p>
              <p className="mt-3 text-ink-secondary">
                {isLoadingSearchedModel
                  ? 'Loading Open-Meteo / CAMS modeled air-quality estimate...'
                  : 'Modeled air-quality data is currently unavailable for this location.'}
              </p>
            </div>
          ) : (
            <p className="mt-4 rounded-xl border border-dashed border-border-input bg-surface-muted p-4 text-xs text-ink-subtle">
              No location selected.
            </p>
          )}

          {filteredLocations.length > 0 && (
            <ul className="mt-4 divide-y divide-border-muted">
              {filteredLocations.map((location) => {
                const classification = classifyUsAqi(location.aqi)
                const isSelected = activeLocation?.id === location.id
                return (
                  <li key={location.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(location.id)}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-lg px-2 py-3 text-left transition-colors hover:bg-surface-muted',
                        isSelected && 'bg-sage-50',
                      )}
                    >
                      <div
                        aria-hidden="true"
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-surface-muted text-sage-400"
                      >
                        <Factory size={16} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold text-ink">
                          {location.name}
                        </p>
                        <p className="text-xs text-ink-subtle">
                          {classification.shortLabel} · Model ref
                        </p>
                      </div>
                      <span className="text-sm font-bold text-ink-strong tabular-nums">
                        {location.aqi ?? 'N/A'}
                      </span>
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: classification.markerColor }}
                      />
                    </button>
                  </li>
                )
              })}
            </ul>
          )}

          {filteredOfficialStations.length > 0 && (
            <div className="mt-4 border-t border-border-muted pt-3">
              <p className="mb-1 px-2 text-[11px] font-semibold tracking-wider text-forest-700 uppercase">
                Verified Official Stations
              </p>
              <ul className="divide-y divide-border-muted">
                {filteredOfficialStations.map((station) => {
                  const isSelected = activeOfficialStation?.id === station.id
                  return (
                    <li key={station.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(station.id)}
                        className={cn(
                          'flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left transition-colors hover:bg-surface-muted',
                          isSelected && 'bg-sage-50',
                        )}
                      >
                        <Radio
                          size={15}
                          aria-hidden="true"
                          className="shrink-0 text-forest-600"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-ink">
                            {station.name}
                          </p>
                          <p className="text-[11px] text-ink-subtle">
                            {station.city}, {station.state} · {station.providerLabel}
                          </p>
                        </div>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
        </Panel>
      </section>
    </div>
  )
}
