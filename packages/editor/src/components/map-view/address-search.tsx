'use client'

import type { GeoLocation } from '@pascal-app/core'
import { Loader2, MapPin, Search, X } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? ''

type GeocodingFeature = {
  id: string
  place_name: string
  center: [number, number] // [lon, lat]
  place_type: string[]
}

type GeocodingResponse = {
  features: GeocodingFeature[]
}

export function AddressSearch({
  onLocationSelect,
}: {
  onLocationSelect: (location: GeoLocation) => void
}) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<GeocodingFeature[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const search = useCallback(async (value: string) => {
    if (value.length < 3) {
      setResults([])
      setIsOpen(false)
      return
    }

    setIsLoading(true)
    try {
      const encoded = encodeURIComponent(value)
      const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encoded}.json?access_token=${MAPBOX_TOKEN}&types=address,place,poi&limit=5`
      const res = await fetch(url)
      const data: GeocodingResponse = await res.json()
      setResults(data.features ?? [])
      setIsOpen(true)
    } catch {
      setResults([])
    } finally {
      setIsLoading(false)
    }
  }, [])

  const handleInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value
      setQuery(value)

      if (debounceRef.current) clearTimeout(debounceRef.current)
      debounceRef.current = setTimeout(() => search(value), 300)
    },
    [search],
  )

  const handleSelect = useCallback(
    (feature: GeocodingFeature) => {
      const [lon, lat] = feature.center
      onLocationSelect({
        lat,
        lon,
        zoom: 19,
        bearing: 0,
        address: feature.place_name,
      })
      setQuery(feature.place_name)
      setIsOpen(false)
      setResults([])
    },
    [onLocationSelect],
  )

  const handleClear = useCallback(() => {
    setQuery('')
    setResults([])
    setIsOpen(false)
  }, [])

  return (
    <div className="relative">
      {/* Search input */}
      <div className="flex items-center gap-2 rounded-xl border border-white/20 bg-black/70 px-3 py-2.5 shadow-lg backdrop-blur-md">
        {isLoading ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-white/50" />
        ) : (
          <Search className="h-4 w-4 shrink-0 text-white/50" />
        )}
        <input
          className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder-white/40 outline-none"
          onChange={handleInput}
          placeholder="Search address or location..."
          type="text"
          value={query}
        />
        {query && (
          <button
            className="shrink-0 text-white/40 transition-colors hover:text-white/70"
            onClick={handleClear}
            type="button"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Results dropdown */}
      {isOpen && results.length > 0 && (
        <div className="absolute top-full mt-1 w-full overflow-hidden rounded-xl border border-white/20 bg-black/80 shadow-xl backdrop-blur-md">
          {results.map((feature) => (
            <button
              className="flex w-full items-start gap-2.5 px-3 py-2.5 text-left transition-colors hover:bg-white/10"
              key={feature.id}
              onClick={() => handleSelect(feature)}
              type="button"
            >
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
              <span className="min-w-0 text-sm text-white/90">{feature.place_name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
