import type { StyleSpecification } from '@maplibre/maplibre-gl-style-spec'

export const SCORE_STOPS = [
  { value: 0, color: '#f7fbff' },
  { value: 0.25, color: '#c6dbef' },
  { value: 0.5, color: '#6baed6' },
  { value: 0.75, color: '#2171b5' },
  { value: 1, color: '#08306b' },
] as const

export const SCORE_GRADIENT = `linear-gradient(to right, ${SCORE_STOPS.map(
  (stop) => `${stop.color} ${stop.value * 100}%`,
).join(', ')})`

export const NO_SCORE_COLOR = '#e7e5e4'
export const REFERENCE_COLOR = '#ea580c'
export const INSPECTED_COLOR = '#0f172a'

export const HK_CENTER: [number, number] = [114.16, 22.33]
export const HISTOGRAM_BINS = 24

const CARTO_SUBDOMAINS = ['a', 'b', 'c', 'd']

export const MAP_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    basemap: {
      type: 'raster',
      tiles: CARTO_SUBDOMAINS.map(
        (subdomain) => `https://${subdomain}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png`,
      ),
      tileSize: 256,
      attribution: '© OpenStreetMap contributors © CARTO',
    },
  },
  layers: [
    {
      id: 'background',
      type: 'background',
      paint: { 'background-color': '#f8fafc' },
    },
    {
      id: 'basemap',
      type: 'raster',
      source: 'basemap',
      paint: { 'raster-opacity': 0.92, 'raster-saturation': -0.25 },
    },
  ],
}
