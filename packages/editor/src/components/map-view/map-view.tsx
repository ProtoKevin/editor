'use client'

import { type GeoLocation, useScene } from '@pascal-app/core'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { useCallback, useEffect, useRef } from 'react'
import { AddressSearch } from './address-search'

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? ''

// Default location (continental US center) when no site location is set
const DEFAULT_CENTER: [number, number] = [-98.5795, 39.8283]
const DEFAULT_ZOOM = 4

export function MapView() {
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const markerRef = useRef<mapboxgl.Marker | null>(null)

  const siteNode = useScene((state) => {
    const rootId = state.rootNodeIds[0]
    if (!rootId) return null
    const node = state.nodes[rootId]
    return node?.type === 'site' ? node : null
  })

  const geoLocation = siteNode?.geoLocation

  // Save map position to site node when user stops moving the map
  const saveMapPosition = useCallback(
    (map: mapboxgl.Map) => {
      if (!siteNode) return
      const center = map.getCenter()
      const zoom = map.getZoom()
      const bearing = map.getBearing()

      useScene.getState().updateNode(siteNode.id, {
        geoLocation: {
          lat: center.lat,
          lon: center.lng,
          zoom,
          bearing,
          address: siteNode.geoLocation?.address,
        },
      })
    },
    [siteNode],
  )

  // Initialize map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return

    mapboxgl.accessToken = MAPBOX_TOKEN

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: 'mapbox://styles/mapbox/satellite-streets-v12',
      center: geoLocation ? [geoLocation.lon, geoLocation.lat] : DEFAULT_CENTER,
      zoom: geoLocation?.zoom ?? DEFAULT_ZOOM,
      bearing: geoLocation?.bearing ?? 0,
    })

    map.addControl(new mapboxgl.NavigationControl(), 'top-right')
    map.addControl(new mapboxgl.ScaleControl({ unit: 'imperial' }), 'bottom-right')

    map.on('moveend', () => saveMapPosition(map))

    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
    }
    // Only run on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Fly to location when geoLocation changes from address search
  useEffect(() => {
    const map = mapRef.current
    if (!map || !geoLocation) return

    const currentCenter = map.getCenter()
    const isSameLocation =
      Math.abs(currentCenter.lat - geoLocation.lat) < 0.0001 &&
      Math.abs(currentCenter.lng - geoLocation.lon) < 0.0001

    if (isSameLocation) return

    map.flyTo({
      center: [geoLocation.lon, geoLocation.lat],
      zoom: geoLocation.zoom,
      bearing: geoLocation.bearing,
      duration: 1800,
      essential: true,
    })

    // Place a marker at the site location
    if (markerRef.current) {
      markerRef.current.remove()
    }
    markerRef.current = new mapboxgl.Marker({ color: '#f59e0b' })
      .setLngLat([geoLocation.lon, geoLocation.lat])
      .addTo(map)
  }, [geoLocation])

  const handleLocationSelect = useCallback(
    (location: GeoLocation) => {
      if (!siteNode) return
      useScene.getState().updateNode(siteNode.id, { geoLocation: location })
    },
    [siteNode],
  )

  return (
    <div className="relative h-full w-full">
      {/* Address search bar */}
      <div className="absolute top-4 left-4 z-10 w-80">
        <AddressSearch onLocationSelect={handleLocationSelect} />
      </div>

      {/* Map container */}
      <div className="h-full w-full" ref={mapContainerRef} />

      {/* Location info overlay */}
      {geoLocation?.address && (
        <div className="absolute bottom-8 left-4 z-10 rounded-lg border border-white/20 bg-black/60 px-3 py-2 text-sm text-white backdrop-blur-sm">
          <div className="font-medium">{geoLocation.address}</div>
          <div className="mt-0.5 text-white/60 text-xs">
            {geoLocation.lat.toFixed(5)}, {geoLocation.lon.toFixed(5)}
          </div>
        </div>
      )}
    </div>
  )
}
