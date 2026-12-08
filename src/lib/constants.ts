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

export interface BasemapDefinition {
  id: string
  label: string
  styleUrl: string
}

/**
 * Keyless vector basemaps served by OpenFreeMap. These are complete MapLibre
 * style documents (tiles, glyphs and sprites included), so the app does not
 * need an API key or a locally assembled raster style.
 */
export const BASEMAPS: BasemapDefinition[] = [
  {
    id: 'positron',
    label: 'Positron',
    styleUrl: 'https://tiles.openfreemap.org/styles/positron',
  },
  {
    id: 'bright',
    label: 'Bright',
    styleUrl: 'https://tiles.openfreemap.org/styles/bright',
  },
  {
    id: 'liberty',
    label: 'Liberty',
    styleUrl: 'https://tiles.openfreemap.org/styles/liberty',
  },
]

export const DEFAULT_BASEMAP = BASEMAPS[0]
