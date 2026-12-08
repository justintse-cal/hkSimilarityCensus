import type { FeatureCollection } from 'geojson'
import type { ExpressionSpecification } from '@maplibre/maplibre-gl-style-spec'
import {
  Map as MapLibreMap,
  NavigationControl,
  Popup,
  ScaleControl,
  setWorkerUrl,
  type GeoJSONSource,
  type MapGeoJSONFeature,
  type MapLayerMouseEvent,
} from 'maplibre-gl'
import { useEffect, useRef, useState } from 'react'

import {
  BASEMAPS,
  DEFAULT_BASEMAP,
  HK_CENTER,
  INSPECTED_COLOR,
  NO_SCORE_COLOR,
  REFERENCE_COLOR,
  SCORE_STOPS,
} from '@/lib/constants'
import { formatInteger, formatScore } from '@/lib/format'
import { normaliseScore, type ScoreDomain, type SimilarityMap } from '@/lib/similarity'
import type { StpugCollection } from '@/lib/types'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import 'maplibre-gl/dist/maplibre-gl.css'

// MapLibre v6 resolves its worker relative to the bundled module, which breaks
// on Vite/GitHub Pages. The worker is copied into public/ by the predev and
// prebuild scripts and served from the app base path instead.
setWorkerUrl(`${import.meta.env.BASE_URL}maplibre-gl-worker.mjs`)

interface MapPanelProps {
  data: StpugCollection | null
  scores: SimilarityMap | null
  domain: ScoreDomain
  threshold: number
  referenceId: string | null
  inspectedId: string | null
  onSelect: (id: string) => void
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }
    return entities[character] ?? character
  })
}

function popupHtml(feature: MapGeoJSONFeature, score: number | undefined): string {
  const properties = feature.properties ?? {}
  const id = escapeHtml(String(properties.stpug ?? ''))
  const population = Number(properties.t_pop ?? 0)
  const scoreLine =
    score === undefined
      ? '<span style="color:#94a3b8">Not scored yet</span>'
      : `Similarity <strong style="color:#0f172a">${formatScore(score)}</strong>`

  return `<div style="font:12px/1.45 system-ui,-apple-system,sans-serif;min-width:150px;color:#334155">
    <div style="font-weight:600;color:#0f172a">${id}</div>
    <div style="margin-top:2px;color:#64748b">Population ${formatInteger(population)}</div>
    <div style="margin-top:5px">${scoreLine}</div>
  </div>`
}

const SCORE_COLOR_EXPRESSION: ExpressionSpecification = [
  'interpolate',
  ['linear'],
  ['feature-state', 't'],
  SCORE_STOPS[0].value,
  SCORE_STOPS[0].color,
  SCORE_STOPS[1].value,
  SCORE_STOPS[1].color,
  SCORE_STOPS[2].value,
  SCORE_STOPS[2].color,
  SCORE_STOPS[3].value,
  SCORE_STOPS[3].color,
  SCORE_STOPS[4].value,
  SCORE_STOPS[4].color,
]

const OUTLINE_COLOR_EXPRESSION: ExpressionSpecification = [
  'case',
  ['boolean', ['feature-state', 'isReference'], false],
  REFERENCE_COLOR,
  ['boolean', ['feature-state', 'isInspected'], false],
  INSPECTED_COLOR,
  'rgba(255,255,255,0.6)',
]

const OUTLINE_WIDTH_EXPRESSION: ExpressionSpecification = [
  'case',
  ['boolean', ['feature-state', 'isReference'], false],
  3,
  ['boolean', ['feature-state', 'isInspected'], false],
  2,
  0.6,
]

const VISIBLE_OPACITY_EXPRESSION: ExpressionSpecification = [
  'case',
  ['boolean', ['feature-state', 'visible'], true],
  1,
  0,
]

export function MapPanel({
  data,
  scores,
  domain,
  threshold,
  referenceId,
  inspectedId,
  onSelect,
}: MapPanelProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const scoresRef = useRef<SimilarityMap | null>(scores)
  const onSelectRef = useRef(onSelect)
  const [ready, setReady] = useState(false)
  const [styleVersion, setStyleVersion] = useState(0)
  const [basemapId, setBasemapId] = useState(DEFAULT_BASEMAP.id)
  const appliedBasemap = useRef(DEFAULT_BASEMAP.id)

  useEffect(() => {
    scoresRef.current = scores
  }, [scores])

  useEffect(() => {
    onSelectRef.current = onSelect
  }, [onSelect])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const map = new MapLibreMap({
      container,
      style: DEFAULT_BASEMAP.styleUrl,
      center: HK_CENTER,
      zoom: 10.4,
      minZoom: 9,
      maxZoom: 16,
      dragRotate: false,
      pitchWithRotate: false,
      attributionControl: {
        compact: true,
        customAttribution: 'Census data: C&SD via CSDI',
      },
    })

    map.addControl(new NavigationControl({ showCompass: false }), 'top-left')
    map.addControl(new ScaleControl({ unit: 'metric', maxWidth: 90 }), 'bottom-right')
    map.touchZoomRotate.disableRotation()
    map.keyboard.disableRotation()

    const popup = new Popup({
      closeButton: false,
      closeOnClick: false,
      offset: 12,
      className: 'stpug-popup',
    })

    mapRef.current = map

    // `style.load` also fires after every basemap switch, so the overlay layers
    // are rebuilt with the new style instead of disappearing with the old one.
    map.on('style.load', () => {
      setReady(true)
      setStyleVersion((version) => version + 1)
    })
    map.on('error', (event) => {
      console.warn('Map error', event.error)
    })

    map.on('click', 'stpug-fill', (event: MapLayerMouseEvent) => {
      popup.remove()
      const id = event.features?.[0]?.properties?.stpug
      if (id) onSelectRef.current(String(id))
    })

    map.on('mousemove', 'stpug-fill', (event: MapLayerMouseEvent) => {
      const feature = event.features?.[0]
      if (!feature) return
      const id = String(feature.properties?.stpug ?? '')
      if (!id) return
      map.getCanvas().style.cursor = 'pointer'
      popup
        .setLngLat(event.lngLat)
        .setHTML(popupHtml(feature, scoresRef.current?.get(id)))
        .addTo(map)
    })

    const canvas = map.getCanvas()
    const closePopup = () => {
      canvas.style.cursor = ''
      popup.remove()
    }

    map.on('mouseleave', 'stpug-fill', closePopup)
    canvas.addEventListener('mouseleave', closePopup)

    const resizeObserver = new ResizeObserver(() => map.resize())
    resizeObserver.observe(container)

    return () => {
      resizeObserver.disconnect()
      canvas.removeEventListener('mouseleave', closePopup)
      popup.remove()
      map.remove()
      mapRef.current = null
      setReady(false)
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map || appliedBasemap.current === basemapId) return

    const basemap = BASEMAPS.find((candidate) => candidate.id === basemapId)
    if (!basemap) return

    appliedBasemap.current = basemapId
    map.setStyle(basemap.styleUrl)
  }, [basemapId])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready || !data) return

    const geojson = data as unknown as FeatureCollection
    const source = map.getSource('stpug') as GeoJSONSource | undefined

    if (source) {
      source.setData(geojson)
      return
    }

    map.addSource('stpug', {
      type: 'geojson',
      data: geojson,
      promoteId: 'fid',
    })

    map.addLayer({
      id: 'stpug-fill',
      type: 'fill',
      source: 'stpug',
      paint: {
        'fill-color': [
          'case',
          ['boolean', ['feature-state', 'hasScore'], false],
          SCORE_COLOR_EXPRESSION,
          NO_SCORE_COLOR,
        ],
        'fill-opacity': [
          '*',
          // Unscored areas stay translucent so the basemap underneath remains legible.
          ['case', ['boolean', ['feature-state', 'hasScore'], false], 0.9, 0.3],
          VISIBLE_OPACITY_EXPRESSION,
        ],
      },
    })

    map.addLayer({
      id: 'stpug-outline',
      type: 'line',
      source: 'stpug',
      paint: {
        'line-color': OUTLINE_COLOR_EXPRESSION,
        'line-width': OUTLINE_WIDTH_EXPRESSION,
        'line-opacity': ['*', 0.95, VISIBLE_OPACITY_EXPRESSION],
      },
    })

    map.fitBounds(
      [
        [113.8, 22.12],
        [114.53, 22.59],
      ],
      { padding: 24, duration: 0 },
    )
  }, [data, ready, styleVersion])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready || !data) return
    if (!map.getSource('stpug')) return

    scoresRef.current = scores

    for (const feature of data.features) {
      const score = scores?.get(feature.properties.stpug)
      map.setFeatureState(
        { source: 'stpug', id: feature.properties.fid },
        {
          hasScore: score !== undefined,
          visible: score === undefined || score >= threshold,
          score: score ?? 0,
          t: score === undefined ? 0 : normaliseScore(score, domain),
          isReference: feature.properties.stpug === referenceId,
          isInspected: feature.properties.stpug === inspectedId,
        },
      )
    }
  }, [data, scores, domain, threshold, referenceId, inspectedId, ready, styleVersion])

  return (
    <div className="relative h-full w-full">
      {/* MapLibre's own stylesheet sets `position: relative` on this element, so
          it must get its size from the parent rather than `absolute inset-0`. */}
      <div
        ref={containerRef}
        className="h-full w-full"
        aria-label="Map of Hong Kong Small Tertiary Planning Unit Groups"
      />
      <div className="absolute right-2 top-2 z-10">
        <Select value={basemapId} onValueChange={setBasemapId}>
          <SelectTrigger
            size="sm"
            aria-label="Basemap"
            className="h-7 bg-background/95 text-[11px] shadow-sm backdrop-blur"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end">
            {BASEMAPS.map((basemap) => (
              <SelectItem key={basemap.id} value={basemap.id} className="text-xs">
                {basemap.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
