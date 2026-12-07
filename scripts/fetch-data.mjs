/**
 * Fetch the CSDI STPUG_21C layer once, normalise it, and write the static
 * dataset consumed by the app. Run with `npm run data`.
 *
 * The WFS returns 211 polygons and 212 properties. Many numeric columns come
 * back as strings, with "-" for nil and "**" for suppressed values. This
 * script coerces the 205 documented attributes, rounds coordinates to six
 * decimals (~0.1 m) and drops consecutive duplicate vertices while keeping
 * every polygon vertex (no simplification).
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const WFS = 'https://portal.csdi.gov.hk/server/services/common/censtatd_rcd_1635933193720_58660/MapServer/WFSServer'
const FILTER = `<Filter><Intersects><PropertyName>SHAPE</PropertyName><gml:Envelope srsName='EPSG:4326'><gml:lowerCorner>22.133 113.816</gml:lowerCorner><gml:upperCorner>22.583 114.516</gml:upperCorner></gml:Envelope></Intersects></Filter>`
const PRECISION = 6

const dictionary = JSON.parse(await readFile(resolve(ROOT, 'src/data/fields.json'), 'utf8'))
const fieldCodes = dictionary.fields.map((field) => field.code)
const derived = new Set(dictionary.fields.filter((field) => field.kind === 'derived').map((field) => field.code))
const blockFields = [...new Set(dictionary.blocks.flatMap((block) => block.fields))]

function coerce(value, code) {
  if (value === null || value === undefined) return derived.has(code) ? null : 0
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  const text = String(value).trim()
  if (text === '' || text === '-') return 0
  if (text === '**') return null
  const parsed = Number(text.replaceAll(',', ''))
  return Number.isFinite(parsed) ? parsed : null
}

function round(value) {
  const factor = 10 ** PRECISION
  return Math.round(value * factor) / factor
}

function cleanRing(ring) {
  const rounded = ring.map(([x, y]) => [round(x), round(y)])
  const deduped = []
  for (const point of rounded) {
    const last = deduped[deduped.length - 1]
    if (!last || last[0] !== point[0] || last[1] !== point[1]) deduped.push(point)
  }
  if (deduped.length === 0) return rounded
  const first = deduped[0]
  const last = deduped[deduped.length - 1]
  if (first[0] !== last[0] || first[1] !== last[1]) deduped.push([...first])
  // A valid linear ring needs four positions. If aggressive rounding collapsed
  // a tiny island, keep the rounded ring instead of the deduped one.
  return deduped.length >= 4 ? deduped : rounded
}

function cleanGeometry(geometry) {
  if (!geometry) return geometry
  if (geometry.type === 'Polygon') {
    return { type: 'Polygon', coordinates: geometry.coordinates.map(cleanRing) }
  }
  if (geometry.type === 'MultiPolygon') {
    return {
      type: 'MultiPolygon',
      coordinates: geometry.coordinates.map((polygon) => polygon.map(cleanRing)),
    }
  }
  throw new Error(`Unsupported geometry type: ${geometry.type}`)
}

function countVertices(feature) {
  const geometry = feature.geometry
  if (!geometry) return 0
  const polygons = geometry.type === 'MultiPolygon' ? geometry.coordinates : [geometry.coordinates]
  return polygons.reduce((total, polygon) => total + polygon.reduce((sum, ring) => sum + ring.length, 0), 0)
}

console.log('Fetching STPUG_21C from CSDI...')
const url = new URL(WFS)
for (const [key, value] of Object.entries({
  service: 'wfs',
  request: 'GetFeature',
  typenames: 'STPUG_21C',
  outputFormat: 'geojson',
  srsName: 'EPSG:4326',
  filter: FILTER,
})) {
  url.searchParams.set(key, value)
}

const response = await fetch(url, { signal: AbortSignal.timeout(180_000) })
if (!response.ok) throw new Error(`WFS request failed: ${response.status} ${response.statusText}`)
const raw = await response.json()
if (!raw.features?.length) {
  throw new Error(`No features returned. Server said: ${JSON.stringify(raw).slice(0, 500)}`)
}
if (raw.features.length !== 211) {
  throw new Error(`Expected 211 features, received ${raw.features.length}`)
}

const seen = new Set()
let sourceVertices = 0
let outputVertices = 0

const features = raw.features.map((feature, index) => {
  const source = feature.properties ?? {}
  const stpug = String(source.stpug ?? '').trim()
  if (!stpug) throw new Error(`Feature ${index} has no stpug code`)
  if (seen.has(stpug)) throw new Error(`Duplicate stpug code: ${stpug}`)
  seen.add(stpug)

  for (const code of fieldCodes) {
    if (!(code in source)) throw new Error(`Feature ${stpug} is missing field ${code}`)
  }

  sourceVertices += countVertices(feature)
  const geometry = cleanGeometry(feature.geometry)
  outputVertices += countVertices({ geometry })

  const properties = {
    fid: index,
    stpug,
    stpug_eng: String(source.stpug_eng ?? stpug).trim(),
    stpug_chi: String(source.stpug_chi ?? stpug).trim(),
  }
  for (const code of fieldCodes) {
    properties[code] = coerce(source[code], code)
  }

  return { type: 'Feature', geometry, properties }
})

// Validate the similarity blocks before writing anything.
for (const block of dictionary.blocks) {
  for (const feature of features) {
    const sum = block.fields.reduce((total, code) => {
      const value = feature.properties[code]
      return total + (typeof value === 'number' ? value : 0)
    }, 0)
    if (!(sum > 0)) {
      throw new Error(`Block ${block.id} has zero support for ${feature.properties.stpug}`)
    }
  }
}

for (const code of blockFields) {
  const nulls = features.filter((feature) => feature.properties[code] === null)
  if (nulls.length) throw new Error(`Block field ${code} has null values in ${nulls.length} features`)
}

const totalPopulation = features.reduce((sum, feature) => sum + feature.properties.t_pop, 0)
if (totalPopulation !== 7_411_945) {
  throw new Error(`Unexpected population total: ${totalPopulation}`)
}

const collection = {
  type: 'FeatureCollection',
  features,
}
const payload = JSON.stringify(collection)
const retrievedAt = new Date().toISOString()

await mkdir(resolve(ROOT, 'public/data'), { recursive: true })
await writeFile(resolve(ROOT, 'public/data/stpug.json'), payload)
await writeFile(
  resolve(ROOT, 'public/data/snapshot.json'),
  JSON.stringify(
    {
      retrievedAt,
      sourceUrl: url.toString(),
      layer: 'STPUG_21C',
      featureCount: features.length,
      attributeCount: fieldCodes.length,
      blockCount: dictionary.blocks.length,
      variableCount: blockFields.length,
      sourceVertices,
      outputVertices,
      outputBytes: Buffer.byteLength(payload),
      totalPopulation,
      attribution:
        'Data: 2021 Population Census (Statistics and Boundaries of Small Tertiary Planning Unit Groups), Census and Statistics Department, Hong Kong SAR, via CSDI.',
    },
    null,
    2,
  ),
)

console.log(`Wrote ${features.length} features to public/data/stpug.json`)
console.log(`Vertices: ${sourceVertices.toLocaleString()} -> ${outputVertices.toLocaleString()} (rounded, deduped)`)
console.log(`Size: ${(Buffer.byteLength(payload) / 1024 / 1024).toFixed(2)} MB`)
console.log(`Population check: ${totalPopulation.toLocaleString()}`)
console.log(`Snapshot: ${retrievedAt}`)
