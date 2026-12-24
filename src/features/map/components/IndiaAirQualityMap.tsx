import { useEffect, useMemo } from 'react'
import L from 'leaflet'
import {
  CircleMarker,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
} from 'react-leaflet'
import {
  classifyUsAqi,
  formatFreshnessLabel,
  formatTimestamp,
} from '@/services/airQuality/aqiScale'
import type { OfficialStation } from '@/services/airQuality/officialStationsService'
import {
  INDIA_MAP_CENTER,
  INDIA_MAP_ZOOM,
} from '@/services/geocoding/indiaRegions'
import type { LocationReading } from '@/types/airQuality'

interface IndiaAirQualityMapProps {
  locations: LocationReading[]
  officialStations: OfficialStation[]
  selectedLocationId: string | null
  focusCoordinates?: { latitude: number; longitude: number } | null
  onSelectLocation: (id: string) => void
}

function createOfficialStationIcon(isSelected: boolean): L.DivIcon {
  const size = isSelected ? 22 : 18
  const borderColor = isSelected ? '#233b30' : '#ffffff'
  return L.divIcon({
    className: 'enviroguard-station-pin',
    html: `<div style="width:${size}px;height:${size}px;background:#315c4a;border:2.5px solid ${borderColor};border-radius:4px;transform:rotate(45deg);box-shadow:0 2px 6px rgba(35,59,48,0.35);"></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  })
}

function MapViewportController({
  locations,
  officialStations,
  selectedLocationId,
  focusCoordinates,
}: {
  locations: LocationReading[]
  officialStations: OfficialStation[]
  selectedLocationId: string | null
  focusCoordinates?: { latitude: number; longitude: number } | null
}) {
  const map = useMap()

  useEffect(() => {
    const selectedModel = locations.find((loc) => loc.id === selectedLocationId)
    if (selectedModel) {
      map.flyTo([selectedModel.latitude, selectedModel.longitude], 10, {
        duration: 0.65,
      })
      return
    }

    const selectedStation = officialStations.find(
      (st) => st.id === selectedLocationId,
    )
    if (selectedStation) {
      map.flyTo([selectedStation.latitude, selectedStation.longitude], 11, {
        duration: 0.65,
      })
      return
    }

    if (focusCoordinates) {
      map.flyTo([focusCoordinates.latitude, focusCoordinates.longitude], 10, {
        duration: 0.65,
      })
      return
    }

    const coords: Array<[number, number]> = [
      ...locations.map((loc) => [loc.latitude, loc.longitude] as [number, number]),
      ...officialStations.map(
        (st) => [st.latitude, st.longitude] as [number, number],
      ),
    ]

    if (coords.length === 0) {
      map.setView(INDIA_MAP_CENTER, INDIA_MAP_ZOOM)
      return
    }

    const bounds = L.latLngBounds(coords)
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 9 })
  }, [locations, officialStations, selectedLocationId, focusCoordinates, map])

  return null
}

function formatReading(value: number | null, unit: string): string {
  return value === null ? 'N/A' : `${value} ${unit}`
}

export function IndiaAirQualityMap({
  locations,
  officialStations,
  selectedLocationId,
  focusCoordinates,
  onSelectLocation,
}: IndiaAirQualityMapProps) {
  const defaultStationIcon = useMemo(() => createOfficialStationIcon(false), [])
  const selectedStationIcon = useMemo(() => createOfficialStationIcon(true), [])

  return (
    <div className="relative h-[380px] w-full overflow-hidden rounded-xl border border-border-subtle sm:h-[460px]">
      <MapContainer
        center={INDIA_MAP_CENTER}
        zoom={INDIA_MAP_ZOOM}
        scrollWheelZoom
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={18}
        />

        <MapViewportController
          locations={locations}
          officialStations={officialStations}
          selectedLocationId={selectedLocationId}
          focusCoordinates={focusCoordinates}
        />

        {/* Layer 1: Regional model reference points (circular markers) */}
        {locations.map((location) => {
          const isSelected = location.id === selectedLocationId
          const classification = classifyUsAqi(location.aqi)

          return (
            <CircleMarker
              key={location.id}
              center={[location.latitude, location.longitude]}
              radius={isSelected ? 15 : 11}
              pathOptions={{
                color: isSelected ? '#233b30' : '#ffffff',
                weight: isSelected ? 3 : 2,
                fillColor: classification.markerColor,
                fillOpacity: 0.9,
              }}
              eventHandlers={{
                click: () => onSelectLocation(location.id),
              }}
            >
              <Popup minWidth={230}>
                <div className="space-y-2 text-xs text-[#304237]">
                  <div>
                    <p className="text-sm font-bold text-[#233b30]">
                      {location.name}
                    </p>
                    <p className="text-[11px] font-medium text-[#3a6f8c]">
                      Regional Model Reference Point (not a physical station)
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-x-3 gap-y-1 border-t border-b border-[#edf0ec] py-2">
                    <span className="text-[#7f8b81]">US AQI</span>
                    <span className="text-right font-bold tabular-nums">
                      {location.aqi !== null
                        ? `${location.aqi} (${classification.shortLabel})`
                        : 'Not available'}
                    </span>
                    <span className="text-[#7f8b81]">PM2.5</span>
                    <span className="text-right font-semibold tabular-nums">
                      {formatReading(
                        location.pollutants.pm25.value,
                        location.pollutants.pm25.unit,
                      )}
                    </span>
                    <span className="text-[#7f8b81]">PM10</span>
                    <span className="text-right font-semibold tabular-nums">
                      {formatReading(
                        location.pollutants.pm10.value,
                        location.pollutants.pm10.unit,
                      )}
                    </span>
                    <span className="text-[#7f8b81]">NO2</span>
                    <span className="text-right tabular-nums">
                      {formatReading(
                        location.pollutants.no2.value,
                        location.pollutants.no2.unit,
                      )}
                    </span>
                    <span className="text-[#7f8b81]">SO2</span>
                    <span className="text-right tabular-nums">
                      {formatReading(
                        location.pollutants.so2.value,
                        location.pollutants.so2.unit,
                      )}
                    </span>
                    <span className="text-[#7f8b81]">CO</span>
                    <span className="text-right tabular-nums">
                      {formatReading(
                        location.pollutants.co.value,
                        location.pollutants.co.unit,
                      )}
                    </span>
                    <span className="text-[#7f8b81]">O3</span>
                    <span className="text-right tabular-nums">
                      {formatReading(
                        location.pollutants.o3.value,
                        location.pollutants.o3.unit,
                      )}
                    </span>
                    <span className="text-[#7f8b81]">Humidity</span>
                    <span className="text-right tabular-nums">
                      {formatReading(location.humidity, location.humidityUnit)}
                    </span>
                  </div>

                  <div className="space-y-0.5 text-[11px] text-[#69766d]">
                    <p>
                      <strong className="font-semibold">Source:</strong>{' '}
                      {location.providerName}
                    </p>
                    <p>
                      <strong className="font-semibold">Updated:</strong>{' '}
                      {formatTimestamp(location.timestamp)} (
                      {formatFreshnessLabel(location.freshness)})
                    </p>
                  </div>
                </div>
              </Popup>
            </CircleMarker>
          )
        })}

        {/* Layer 2: Verified physical official monitoring stations (diamond markers) */}
        {officialStations.map((station) => {
          const isSelected = station.id === selectedLocationId
          return (
            <Marker
              key={station.id}
              position={[station.latitude, station.longitude]}
              icon={isSelected ? selectedStationIcon : defaultStationIcon}
              eventHandlers={{
                click: () => onSelectLocation(station.id),
              }}
            >
              <Popup minWidth={240}>
                <div className="space-y-2 text-xs text-[#304237]">
                  <div>
                    <p className="text-sm font-bold text-[#233b30]">
                      {station.name}
                    </p>
                    <p className="text-[11px] font-semibold text-[#315c4a]">
                      Official Monitoring Station (government-operated)
                    </p>
                    <p className="text-[11px] text-[#69766d]">
                      {station.city}, {station.state}
                      {station.stationCode ? ` · ${station.stationCode}` : ''}
                    </p>
                  </div>

                  <div className="border-t border-b border-[#edf0ec] py-2">
                    {station.measurements.length === 0 ? (
                      <p className="text-[11px] text-[#7f8b81]">
                        No station-observed measurements persisted yet.
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                        {station.measurements.map((m) => (
                          <div key={m.pollutant} className="contents">
                            <span className="text-[#7f8b81] uppercase">
                              {m.pollutant.replace('_', '.')}
                            </span>
                            <span className="text-right font-semibold tabular-nums">
                              {formatReading(m.value, m.unit)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-0.5 text-[11px] text-[#69766d]">
                    <p>
                      <strong className="font-semibold">Provider:</strong>{' '}
                      {station.providerLabel}
                    </p>
                    <p>
                      <strong className="font-semibold">Observed:</strong>{' '}
                      {formatTimestamp(station.latestMeasuredAt)} (
                      {formatFreshnessLabel(station.freshness)})
                    </p>
                    <p className="tabular-nums">
                      <strong className="font-semibold">Coords:</strong>{' '}
                      {station.latitude.toFixed(4)}° N,{' '}
                      {station.longitude.toFixed(4)}° E
                    </p>
                  </div>
                </div>
              </Popup>
            </Marker>
          )
        })}
      </MapContainer>
    </div>
  )
}
