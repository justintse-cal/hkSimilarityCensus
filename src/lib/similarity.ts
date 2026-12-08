import type { BlockDefinition, StpugFeature, StpugProperties } from './types'

/** A profile is a set of unit-normalised share vectors, one per attribute block. */
export type Profile = Map<string, number[]>
export type SimilarityMap = Map<string, number>
/** Relative weight per attribute block. Missing blocks default to 1. */
export type BlockWeights = Record<string, number>

export interface ScoreDomain {
  min: number
  max: number
}

export interface HistogramBin {
  start: number
  end: number
  mid: number
  count: number
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function numericValue(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0
}

/**
 * Convert raw census counts to within-block shares. Each block is normalised to
 * unit length so every selected domain contributes equally to the cosine, even
 * though blocks have different numbers of categories and universes.
 */
export function prepareProfile(properties: StpugProperties, blocks: BlockDefinition[]): Profile {
  const profile: Profile = new Map()

  for (const block of blocks) {
    const counts = block.fields.map((code) => numericValue(properties[code]))
    const total = counts.reduce((sum, count) => sum + count, 0)
    if (total <= 0) continue

    const shares = counts.map((count) => count / total)
    const norm = Math.sqrt(shares.reduce((sum, share) => sum + share * share, 0))
    if (norm <= 0) continue

    profile.set(block.id, shares.map((share) => share / norm))
  }

  return profile
}

/** Per-block cosine similarities over the blocks both profiles have. */
export function blockScores(a: Profile, b: Profile): Map<string, number> {
  const scores = new Map<string, number>()

  for (const [id, left] of a) {
    const right = b.get(id)
    if (!right || right.length !== left.length) continue

    let dot = 0
    for (let index = 0; index < left.length; index += 1) {
      dot += left[index] * right[index]
    }
    scores.set(id, clamp(dot, 0, 1))
  }

  return scores
}

/**
 * Weighted mean of the per-block cosine similarities over the blocks both
 * profiles have. Blocks without an explicit weight count as 1, which keeps the
 * unweighted (equal-domain) score unchanged.
 */
export function blockCosine(a: Profile, b: Profile, weights?: BlockWeights): number | null {
  let total = 0
  let weightSum = 0

  for (const [id, score] of blockScores(a, b)) {
    const weight = weights?.[id] ?? 1
    if (weight <= 0) continue
    total += score * weight
    weightSum += weight
  }

  return weightSum === 0 ? null : clamp(total / weightSum, 0, 1)
}

export function computeSimilarities(
  reference: StpugFeature,
  features: StpugFeature[],
  blocks: BlockDefinition[],
  weights?: BlockWeights,
): SimilarityMap {
  const referenceProfile = prepareProfile(reference.properties, blocks)
  const scores: SimilarityMap = new Map()

  for (const feature of features) {
    const id = feature.properties.stpug
    if (id === reference.properties.stpug) {
      scores.set(id, 1)
      continue
    }

    const score = blockCosine(
      referenceProfile,
      prepareProfile(feature.properties, blocks),
      weights,
    )
    if (score !== null) scores.set(id, score)
  }

  return scores
}

/** Color domain: fixed 0–1, or stretched over the observed scores. */
export function scoreDomain(scores: Iterable<number>, stretch: boolean): ScoreDomain {
  if (!stretch) return { min: 0, max: 1 }

  let min = Number.POSITIVE_INFINITY
  let max = Number.NEGATIVE_INFINITY
  for (const score of scores) {
    if (score < min) min = score
    if (score > max) max = score
  }

  if (!Number.isFinite(min) || !Number.isFinite(max)) return { min: 0, max: 1 }
  if (max - min < 0.001) {
    const pad = 0.005
    return { min: clamp(min - pad, 0, 1), max: clamp(max + pad, 0, 1) }
  }

  return { min, max }
}

export function normaliseScore(score: number, domain: ScoreDomain): number {
  if (domain.max <= domain.min) return 0.5
  return clamp((score - domain.min) / (domain.max - domain.min), 0, 1)
}

export function buildHistogram(scores: number[], binCount = 24): HistogramBin[] {
  if (scores.length === 0) return []

  let min = Number.POSITIVE_INFINITY
  let max = Number.NEGATIVE_INFINITY
  for (const score of scores) {
    if (score < min) min = score
    if (score > max) max = score
  }

  if (max - min < 1e-9) {
    return [{ start: min, end: max, mid: min, count: scores.length }]
  }

  const width = (max - min) / binCount
  const bins: HistogramBin[] = Array.from({ length: binCount }, (_, index) => ({
    start: min + index * width,
    end: min + (index + 1) * width,
    mid: min + (index + 0.5) * width,
    count: 0,
  }))

  for (const score of scores) {
    let index = Math.floor((score - min) / width)
    if (index >= binCount) index = binCount - 1
    if (index < 0) index = 0
    bins[index].count += 1
  }

  return bins
}

export function topSimilar(
  scores: SimilarityMap,
  referenceId: string,
  limit = 10,
): { id: string; score: number }[] {
  return [...scores.entries()]
    .filter(([id]) => id !== referenceId)
    .map(([id, score]) => ({ id, score }))
    .sort((left, right) => right.score - left.score || left.id.localeCompare(right.id))
    .slice(0, limit)
}
