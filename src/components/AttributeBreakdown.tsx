import { useMemo } from 'react'

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { formatScore } from '@/lib/format'
import {
  blockScores,
  prepareProfile,
  type BlockWeights,
} from '@/lib/similarity'
import type { BlockDefinition, StpugFeature } from '@/lib/types'
import { cn } from '@/lib/utils'

interface AttributeBreakdownProps {
  reference: StpugFeature
  target: StpugFeature
  blocks: BlockDefinition[]
  weights: BlockWeights
}

interface ContributionRow {
  id: string
  label: string
  score: number
  contribution: number
}

export function AttributeBreakdown({
  reference,
  target,
  blocks,
  weights,
}: AttributeBreakdownProps) {
  const rows = useMemo(() => {
    const raw = blockScores(
      prepareProfile(reference.properties, blocks),
      prepareProfile(target.properties, blocks),
    )
    const entries = blocks
      .filter((block) => (weights[block.id] ?? 1) > 0 && raw.has(block.id))
      .map((block) => ({
        id: block.id,
        label: block.label,
        score: raw.get(block.id) ?? 0,
        weight: weights[block.id] ?? 1,
      }))
    const weightSum = entries.reduce((sum, entry) => sum + entry.weight, 0)
    if (weightSum === 0) return []

    return entries
      .map<ContributionRow>((entry) => ({
        id: entry.id,
        label: entry.label,
        score: entry.score,
        contribution: (entry.score * entry.weight) / weightSum,
      }))
      .sort((left, right) => right.contribution - left.contribution)
  }, [reference, target, blocks, weights])

  if (reference.properties.stpug === target.properties.stpug || rows.length === 0) {
    return null
  }

  const drivers = rows.slice(0, 3)
  const reducers = [...rows].sort((left, right) => left.score - right.score).slice(0, 3)
  const driverLabels = drivers.map((row) => row.label)
  const reducerLabels = reducers.map((row) => row.label)

  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>Attribute breakdown</CardTitle>
        <CardDescription>
          Domain agreement between {reference.properties.stpug} and {target.properties.stpug}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Similarity is lifted mainly by <span className="text-foreground">{driverLabels.join(', ')}</span>
          {reducerLabels.length > 0 && (
            <>
              , and held back by <span className="text-foreground">{reducerLabels.join(', ')}</span>
            </>
          )}
          .
        </p>

        <div className="space-y-1.5">
          {[...drivers, ...reducers.filter((row) => !drivers.includes(row))].map((row) => {
            const isDriver = drivers.includes(row)
            return (
              <div key={row.id} className="flex items-center gap-2">
                <span className="w-28 shrink-0 truncate text-[10px] text-muted-foreground">
                  {row.label}
                </span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                  <span
                    className={cn(
                      'block h-full rounded-full',
                      isDriver ? 'bg-emerald-600' : 'bg-orange-500',
                    )}
                    style={{ width: `${Math.max(row.score * 100, 2)}%` }}
                  />
                </span>
                <span className="w-8 shrink-0 text-right font-mono text-[10px] tabular-nums">
                  {formatScore(row.score)}
                </span>
              </div>
            )
          })}
        </div>

        <p className="text-[10px] leading-relaxed text-muted-foreground">
          Green rows are the strongest agreements in the weighted mean; orange rows are the biggest
          drags.
        </p>
      </CardContent>
    </Card>
  )
}
