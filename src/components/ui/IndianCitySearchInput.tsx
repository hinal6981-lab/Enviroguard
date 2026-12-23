import { useEffect, useState } from 'react'
import { Loader2, MapPin, Search } from 'lucide-react'
import {
  searchIndiaLocations,
  type IndiaPlaceResult,
} from '@/services/geocoding/openMeteoGeocoding'

interface IndianCitySearchInputProps {
  placeholder?: string
  ariaLabel?: string
  onSelectPlace: (place: IndiaPlaceResult) => void
}

export function IndianCitySearchInput({
  placeholder = 'Add any Indian city or town...',
  ariaLabel = 'Search any Indian city or town',
  onSelectPlace,
}: IndianCitySearchInputProps) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<IndiaPlaceResult[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const trimmed = query.trim()
    if (trimmed.length < 2) {
      return
    }

    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      setIsSearching(true)
      setError(null)
      searchIndiaLocations(trimmed, controller.signal)
        .then((items) => {
          if (!controller.signal.aborted) {
            setResults(items)
          }
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return
          setError(err instanceof Error ? err.message : 'Unable to search cities.')
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setIsSearching(false)
          }
        })
    }, 300)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [query])

  const handleSelect = (place: IndiaPlaceResult) => {
    onSelectPlace(place)
    setQuery('')
    setResults([])
    setError(null)
  }

  return (
    <div className="relative w-full sm:max-w-xs">
      <Search
        size={14}
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-subtle"
      />
      <input
        type="search"
        value={query}
        onChange={(event) => {
          const next = event.target.value
          setQuery(next)
          if (next.trim().length < 2) {
            setResults([])
            setError(null)
          }
        }}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="w-full rounded-lg border border-border-input bg-canvas py-1.5 pr-8 pl-8 text-xs text-ink placeholder:text-ink-subtle focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-forest-600"
      />
      {isSearching && (
        <Loader2
          size={13}
          aria-hidden="true"
          className="absolute top-1/2 right-2.5 -translate-y-1/2 animate-spin text-ink-subtle"
        />
      )}

      {error && (
        <p className="mt-1 text-[11px] text-status-danger-text">{error}</p>
      )}

      {results.length > 0 && (
        <ul
          role="listbox"
          aria-label="Indian city search results"
          className="absolute right-0 left-0 z-30 mt-1 max-h-56 overflow-y-auto rounded-lg border border-border-subtle bg-surface py-1 shadow-lg"
        >
          {results.map((place) => (
            <li key={place.id}>
              <button
                type="button"
                onClick={() => handleSelect(place)}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-ink transition-colors hover:bg-surface-muted"
              >
                <MapPin size={13} aria-hidden="true" className="shrink-0 text-forest-600" />
                <span className="truncate font-medium">{place.name}</span>
                <span className="ml-auto shrink-0 text-[11px] text-ink-subtle">
                  {place.state}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
