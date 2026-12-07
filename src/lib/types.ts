import type { Geometry } from 'geojson'

export type FieldKind = 'count' | 'derived'

export interface FieldDefinition {
  code: string
  group: string
  label: string
  kind: FieldKind
}

export interface BlockDefinition {
  id: string
  label: string
  note: string
  fields: string[]
  categories: string[]
}

export interface DisplayDefinition {
  code: string
  label: string
  format: 'integer' | 'decimal' | 'currency'
}

export interface DictionarySource {
  dataset: string
  provider: string
  portal: string
  layer: string
  fieldsUrl: string
}

export interface FieldDictionary {
  source: DictionarySource
  identifiers: { code: string; label: string }[]
  fields: FieldDefinition[]
  blocks: BlockDefinition[]
  display: DisplayDefinition[]
}

export type PropertyValue = number | string | null

export interface StpugProperties {
  fid: number
  stpug: string
  stpug_eng: string
  stpug_chi: string
  [code: string]: PropertyValue
}

export interface StpugFeature {
  type: 'Feature'
  geometry: Geometry
  properties: StpugProperties
}

export interface StpugCollection {
  type: 'FeatureCollection'
  features: StpugFeature[]
}

export interface Snapshot {
  retrievedAt: string
  sourceUrl: string
  layer: string
  featureCount: number
  attributeCount: number
  blockCount: number
  variableCount: number
  sourceVertices: number
  outputVertices: number
  outputBytes: number
  totalPopulation: number
  attribution: string
}
