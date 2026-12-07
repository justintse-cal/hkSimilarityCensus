import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import { computeSimilarities, prepareProfile, topSimilar } from './similarity'
import type { FieldDictionary, StpugCollection } from './types'

const dictionary = JSON.parse(
  readFileSync(resolve(process.cwd(), 'src/data/fields.json'), 'utf8'),
) as FieldDictionary

const collection = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/data/stpug.json'), 'utf8'),
) as StpugCollection

describe('committed STPUG dataset', () => {
  it('has 211 unique areas and the full attribute set', () => {
    expect(collection.features).toHaveLength(211)
    expect(new Set(collection.features.map((feature) => feature.properties.stpug)).size).toBe(211)

    for (const feature of collection.features) {
      for (const field of dictionary.fields) {
        const value = feature.properties[field.code]
        if (field.kind === 'count') {
          expect(value).toBeTypeOf('number')
        } else {
          expect(value === null || typeof value === 'number').toBe(true)
        }
      }
    }
  })

  it('has positive support for every similarity block', () => {
    for (const feature of collection.features) {
      for (const block of dictionary.blocks) {
        const sum = block.fields.reduce((total, code) => {
          const value = feature.properties[code]
          return total + (typeof value === 'number' ? value : 0)
        }, 0)
        expect(sum).toBeGreaterThan(0)
      }
    }
  })

  it('reconciles the population total', () => {
    const total = collection.features.reduce(
      (sum, feature) => sum + Number(feature.properties.t_pop),
      0,
    )
    expect(total).toBe(7_411_945)
  })

  it('produces sane similarities for a real reference area', () => {
    const reference = collection.features.find((feature) => feature.properties.stpug === '111')
    expect(reference).toBeDefined()

    const scores = computeSimilarities(reference!, collection.features, dictionary.blocks)
    expect(scores.size).toBe(211)
    expect(scores.get('111')).toBe(1)

    const ranked = topSimilar(scores, '111', 10)
    expect(ranked.map((row) => row.id)).toContain('112')
    expect(ranked[0].score).toBeGreaterThan(0.95)

    const profile = prepareProfile(reference!.properties, dictionary.blocks)
    expect(profile.size).toBe(dictionary.blocks.length)
  })
})
