import { useEffect, useMemo, useRef, useState } from 'react'
import { Loader2, MapPin, Radio, Search, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Badge } from '@/components/ui/Badge'
import { IconButton } from '@/components/ui/IconButton'
import { useOfficialStations } from '@/hooks/useOfficialStations'
import { useTrackedLocations } from '@/hooks/useTrackedLocations'
import { cn } from '@/lib/cn'
import {
  searchIndiaLocations,
  type IndiaPlaceResult,
} from '@/services/geocoding/openMeteoGeocoding'

export type GlobalSearchTarget =
  | {
      kind: 'station'
      stationId: string
      label: string
    }
  | {
      kind: 'place'
      place: IndiaPlaceResult
    }

interface GlobalSearchResultItem {
  key: string
  category: 'station' | 'tracked' | 'city'
  title: string
  subtitle: string
  meta: string
  badgeLabel: string
  badgeTone: 'good' | 'info'
  target: GlobalSearchTarget
}

interface GlobalLocationSearchModalProps {
  isOpen: boolean
  onClose: () => void
}

export function GlobalLocationSearchModal({
  isOpen,
  onClose,
}: GlobalLocationSearchModalProps) {
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const { stations, isLoading: isLoadingStations } = useOfficialStations()
  const { locations: trackedLocations } = useTrackedLocations()

  const [query, setQuery] = useState('')
  const [cityResults, setCityResults] = useState<IndiaPlaceResult[]>([])
  const [isSearchingCities, setIsSearchingCities] = useState(false)
  const [citySearchError, setCitySearchError] = useState<string | null>(null)
  const [activeIndex, setActiveIndex] = useState(0)

  useEffect(() => {
    if (!isOpen) return
    const timer = window.setTimeout(() => {
      inputRef.current?.focus()
    }, 20)
    return () => window.clearTimeout(timer)
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    const trimmed = query.trim()
    if (trimmed.length < 2) return

    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      setIsSearchingCities(true)
      setCitySearchError(null)
      searchIndiaLocations(trimmed, controller.signal)
        .then((results) => {
          if (!controller.signal.aborted) {
            setCityResults(results)
          }
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return
          setCitySearchError(
            err instanceof Error
              ? err.message
              : 'Unable to search Indian cities right now.',
          )
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setIsSearchingCities(false)
          }
        })
    }, 280)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [isOpen, query])

  const combinedResults = useMemo<GlobalSearchResultItem[]>(() => {
    const trimmed = query.trim().toLowerCase()
    if (trimmed.length < 2) return []

    const matchingStations: GlobalSearchResultItem[] = stations
      .filter((station) => {
        const hay = `${station.name} ${station.city} ${station.state} ${station.stationCode ?? ''} ${station.externalStationId} ${station.providerLabel}`.toLowerCase()
        return hay.includes(trimmed)
      })
      .slice(0, 6)
      .map((station) => ({
        key: `station:${station.id}`,
        category: 'station',
        title: station.name,
        subtitle: `${station.city}, ${station.state}`,
        meta: `${station.providerLabel} · ${station.latitude.toFixed(3)}° N, ${station.longitude.toFixed(3)}° E`,
        badgeLabel: 'Official Station',
        badgeTone: 'good',
        target: {
          kind: 'station',
          stationId: station.id,
          label: `${station.name} (${station.city})`,
        },
      }))

    const matchingTracked: GlobalSearchResultItem[] = trackedLocations
      .filter((loc) => {
        const hay = `${loc.name} ${loc.shortName} ${loc.zoneType}`.toLowerCase()
        return hay.includes(trimmed)
      })
      .slice(0, 4)
      .map((loc) => ({
        key: `tracked:${loc.id}`,
        category: 'tracked',
        title: loc.name,
        subtitle: loc.zoneType,
        meta: `${loc.latitude.toFixed(3)}° N, ${loc.longitude.toFixed(3)}° E`,
        badgeLabel: 'Tracked Location',
        badgeTone: 'info',
        target: {
          kind: 'place',
          place: {
            id: loc.id,
            name: loc.shortName,
            state: loc.zoneType.split('·')[0]?.trim() || 'India',
            district: null,
            latitude: loc.latitude,
            longitude: loc.longitude,
            label: loc.name,
          },
        },
      }))

    const trackedIds = new Set(trackedLocations.map((loc) => loc.id))
    const matchingCities: GlobalSearchResultItem[] = cityResults
      .filter((place) => !trackedIds.has(place.id))
      .slice(0, 8)
      .map((place) => ({
        key: `city:${place.id}`,
        category: 'city',
        title: place.name,
        subtitle: place.district ? `${place.district}, ${place.state}` : place.state,
        meta: `${place.latitude.toFixed(3)}° N, ${place.longitude.toFixed(3)}° E`,
        badgeLabel: 'Indian City',
        badgeTone: 'info',
        target: {
          kind: 'place',
          place,
        },
      }))

    return [...matchingStations, ...matchingTracked, ...matchingCities]
  }, [cityResults, query, stations, trackedLocations])

  const safeActiveIndex =
    combinedResults.length === 0
      ? -1
      : Math.min(activeIndex, combinedResults.length - 1)

  const handleClose = () => {
    setQuery('')
    setCityResults([])
    setCitySearchError(null)
    setActiveIndex(0)
    onClose()
  }

  const handleSelectResult = (item: GlobalSearchResultItem) => {
    handleClose()
    navigate('/map', {
      state: { selectedSearchTarget: item.target },
    })
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      handleClose()
      return
    }

    if (combinedResults.length === 0) return

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((prev) => (prev + 1) % combinedResults.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex(
        (prev) => (prev - 1 + combinedResults.length) % combinedResults.length,
      )
    } else if (event.key === 'Enter' && safeActiveIndex >= 0) {
      event.preventDefault()
      handleSelectResult(combinedResults[safeActiveIndex])
    }
  }

  if (!isOpen) return null

  const trimmedQuery = query.trim()

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-16 sm:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label="Search Indian cities and monitoring stations"
    >
      <button
        type="button"
        aria-label="Close search overlay"
        onClick={handleClose}
        className="fixed inset-0 bg-ink-strong/40 backdrop-blur-[1px]"
      />

      <div className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-border-subtle bg-surface shadow-xl">
        <div className="flex items-center gap-2.5 border-b border-border-muted px-4 py-3">
          <Search size={18} aria-hidden="true" className="shrink-0 text-forest-600" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => {
              const next = event.target.value
              setQuery(next)
              setActiveIndex(0)
              if (next.trim().length < 2) {
                setCityResults([])
                setCitySearchError(null)
                setIsSearchingCities(false)
              }
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search Indian cities, monitoring stations, or sensors..."
            aria-label="Search Indian cities, monitoring stations, or sensor locations"
            aria-activedescendant={
              safeActiveIndex >= 0
                ? `global-search-option-${safeActiveIndex}`
                : undefined
            }
            className="min-w-0 flex-1 bg-transparent text-sm text-ink placeholder:text-ink-subtle focus:outline-none"
          />
          {(isSearchingCities || isLoadingStations) && trimmedQuery.length >= 2 && (
            <Loader2
              size={16}
              aria-hidden="true"
              className="shrink-0 animate-spin text-forest-600"
            />
          )}
          <IconButton label="Close search" onClick={handleClose}>
            <X size={18} aria-hidden="true" />
          </IconButton>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {trimmedQuery.length < 2 ? (
            <div className="px-3 py-6 text-center text-xs text-ink-subtle">
              Type at least 2 characters to search Indian cities, official
              CPCB/OpenAQ monitoring stations, or tracked locations.
            </div>
          ) : combinedResults.length === 0 && !isSearchingCities ? (
            <div className="px-3 py-6 text-center text-xs text-ink-subtle">
              {citySearchError
                ? citySearchError
                : `No matching Indian cities or monitoring stations found for "${trimmedQuery}".`}
            </div>
          ) : (
            <ul role="listbox" aria-label="Search results" className="space-y-1">
              {combinedResults.map((item, idx) => {
                const isActive = idx === safeActiveIndex
                return (
                  <li key={item.key}>
                    <button
                      id={`global-search-option-${idx}`}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => handleSelectResult(item)}
                      className={cn(
                        'flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors',
                        isActive ? 'bg-sage-50' : 'hover:bg-surface-muted',
                      )}
                    >
                      <div
                        aria-hidden="true"
                        className={cn(
                          'mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg',
                          item.category === 'station'
                            ? 'bg-sage-100 text-forest-600'
                            : 'bg-surface-muted text-ink-muted',
                        )}
                      >
                        {item.category === 'station' ? (
                          <Radio size={15} />
                        ) : (
                          <MapPin size={15} />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-xs font-semibold text-ink-strong">
                            {item.title}
                          </span>
                          <Badge tone={item.badgeTone}>{item.badgeLabel}</Badge>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-ink-secondary">
                          {item.subtitle}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-ink-subtle tabular-nums">
                          {item.meta}
                        </p>
                      </div>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border-muted bg-canvas px-4 py-2 text-[11px] text-ink-subtle">
          <span>Use ↑↓ to navigate, Enter to view on Pollution Map</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  )
}
