import { describe, expect, it } from 'vitest'

import {
  blockCosine,
  blockScores,
  buildHistogram,
  computeSimilarities,
  normaliseScore,
  prepareProfile,
  scoreDomain,
  topSimilar,
} from './similarity'
import type { BlockDefinition, StpugFeature, StpugProperties } from './types'

const blocks: BlockDefinition[] = [
  { id: 'a', label: 'A', note: '', fields: ['a1', 'a2'], categories: ['x', 'y'] },
  { id: 'b', label: 'B', note: '', fields: ['b1', 'b2', 'b3'], categories: ['x', 'y', 'z'] },
]

function feature(id: string, values: Record<string, number>): StpugFeature {
  const properties: StpugProperties = {
    fid: Number(id) || 0,
    stpug: id,
    stpug_eng: id,
    stpug_chi: id,
    ...values,
  }
  return {
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [0, 0] },
    properties,
  }
}

describe('prepareProfile', () => {
  it('turns counts into within-block shares and ignores empty blocks', () => {
    const profile = prepareProfile(feature('1', { a1: 3, a2: 1, b1: 0, b2: 0, b3: 0 }).properties, blocks)

    expect(profile.size).toBe(1)
    expect(profile.get('a')).toEqual([3 / Math.sqrt(10), 1 / Math.sqrt(10)])
  })

  it('ignores negative, null and non-numeric values', () => {
    const profile = prepareProfile(
      { fid: 0, stpug: '1', stpug_eng: '1', stpug_chi: '1', a1: -4, a2: 2, b1: null },
      blocks,
    )

    expect(profile.get('a')).toEqual([0, 1])
  })
})

describe('blockCosine', () => {
  it('scores identical profiles at 1 and averages one identical and one orthogonal block at 0.5', () => {
    const left = prepareProfile(feature('1', { a1: 1, a2: 0, b1: 1, b2: 0, b3: 0 }).properties, blocks)
    const same = prepareProfile(feature('2', { a1: 10, a2: 0, b1: 10, b2: 0, b3: 0 }).properties, blocks)
    const half = prepareProfile(feature('3', { a1: 0, a2: 1, b1: 1, b2: 0, b3: 0 }).properties, blocks)

    expect(blockCosine(left, same)).toBeCloseTo(1, 10)
    expect(blockCosine(left, half)).toBeCloseTo(0.5, 10)
  })

  it('weights blocks equally rather than weighting categories', () => {
    const leftFeature = feature('1', { a1: 1, a2: 1, b1: 1, b2: 1, b3: 1 })
    const rightFeature = feature('2', { a1: 1, a2: 1, b1: 9, b2: 1, b3: 1 })
    const left = prepareProfile(leftFeature.properties, blocks)
    const right = prepareProfile(rightFeature.properties, blocks)

    const dot = (a: number[], b: number[]) => a.reduce((sum, value, index) => sum + value * b[index], 0)
    const blockA = dot(left.get('a')!, right.get('a')!)
    const blockB = dot(left.get('b')!, right.get('b')!)

    expect(blockA).toBeCloseTo(1, 10)
    expect(blockCosine(left, right)).toBeCloseTo((blockA + blockB) / 2, 10)
    expect(blockB).toBeLessThan(1)
  })

  it('averages only the blocks both profiles have', () => {
    const left = prepareProfile(feature('1', { a1: 1, a2: 0, b1: 1, b2: 0, b3: 0 }).properties, blocks)
    const right = prepareProfile(feature('2', { a1: 1, a2: 0 }).properties, blocks)

    expect(blockCosine(left, right)).toBeCloseTo(1, 10)
  })

  it('returns null when there is no shared block', () => {
    const left = prepareProfile(feature('1', { a1: 1, a2: 0 }).properties, blocks)
    const right = prepareProfile(feature('2', { b1: 1, b2: 0, b3: 0 }).properties, blocks)

    expect(blockCosine(left, right)).toBeNull()
  })

  it('applies per-block weights to the mean', () => {
    const leftFeature = feature('1', { a1: 1, a2: 1, b1: 1, b2: 1, b3: 1 })
    const rightFeature = feature('2', { a1: 1, a2: 1, b1: 9, b2: 1, b3: 1 })
    const left = prepareProfile(leftFeature.properties, blocks)
    const right = prepareProfile(rightFeature.properties, blocks)
    const unit = blockScores(left, right)

    expect(blockCosine(left, right, { a: 3, b: 1 })).toBeCloseTo(
      (unit.get('a')! * 3 + unit.get('b')!) / 4,
      10,
    )
    expect(blockCosine(left, right, { a: 0, b: 0 })).toBeNull()
  })
})

describe('computeSimilarities and ranking', () => {
  const reference = feature('1', { a1: 8, a2: 2, b1: 4, b2: 4, b3: 2 })
  const features = [
    reference,
    feature('2', { a1: 7, a2: 3, b1: 3, b2: 5, b3: 2 }),
    feature('3', { a1: 0, a2: 10, b1: 0, b2: 0, b3: 10 }),
  ]

  it('includes the reference at exactly 1 and keeps scores in range', () => {
    const scores = computeSimilarities(reference, features, blocks, { a: 1, b: 1 })

    expect(scores.get('1')).toBe(1)
    expect(scores.size).toBe(3)
    for (const score of scores.values()) {
      expect(score).toBeGreaterThanOrEqual(0)
      expect(score).toBeLessThanOrEqual(1)
    }
  })

  it('excludes the reference from the ranked list', () => {
    const scores = computeSimilarities(reference, features, blocks)
    const ranked = topSimilar(scores, '1', 10)

    expect(ranked).toHaveLength(2)
    expect(ranked[0].id).toBe('2')
  })
})

describe('histogram and domain', () => {
  it('bins every score exactly once', () => {
    const scores = [0.8, 0.81, 0.9, 0.95, 1, 0.88]
    const bins = buildHistogram(scores, 5)

    expect(bins).toHaveLength(5)
    expect(bins.reduce((sum, bin) => sum + bin.count, 0)).toBe(scores.length)
    expect(bins.at(-1)!.count).toBeGreaterThan(0)
  })

  it('handles a degenerate distribution', () => {
    const bins = buildHistogram([0.9, 0.9, 0.9])

    expect(bins).toHaveLength(1)
    expect(bins[0].count).toBe(3)
  })

  it('stretches the domain but can use the fixed 0-1 scale', () => {
    const scores = [0.8, 0.9, 0.99]

    expect(scoreDomain(scores, true)).toEqual({ min: 0.8, max: 0.99 })
    expect(scoreDomain(scores, false)).toEqual({ min: 0, max: 1 })
    expect(normaliseScore(0.9, { min: 0.8, max: 1 })).toBeCloseTo(0.5)
  })
})
