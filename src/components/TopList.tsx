import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { formatInteger, formatScore } from '@/lib/format'
import type { StpugFeature } from '@/lib/types'

interface TopListProps {
  rows: { id: string; score: number }[]
  featuresById: Map<string, StpugFeature>
  inspectedId: string | null
  onInspect: (id: string) => void
}

export function TopList({ rows, featuresById, inspectedId, onInspect }: TopListProps) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>Most similar areas</CardTitle>
        <CardDescription>Top 10 excluding the reference</CardDescription>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="py-3 text-xs text-muted-foreground">Run to rank similar areas.</p>
        ) : (
          <div className="-mx-1">
            <div className="flex items-center gap-2 px-2 pb-1.5 text-[9px] uppercase tracking-wide text-muted-foreground">
              <span className="w-4 shrink-0 text-right">#</span>
              <span className="w-10 shrink-0">STPUG</span>
              <span className="flex-1 text-right">Score</span>
              <span className="w-14 shrink-0 text-right">Population</span>
            </div>
            <ol className="space-y-0.5">
              {rows.map((row, index) => {
                const feature = featuresById.get(row.id)
                const population = Number(feature?.properties.t_pop ?? 0)
                return (
                  <li key={row.id}>
                    <button
                      type="button"
                      onClick={() => onInspect(row.id)}
                      className={cn(
                        'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none',
                        inspectedId === row.id && 'bg-muted',
                      )}
                    >
                      <span className="w-4 shrink-0 text-right text-[10px] tabular-nums text-muted-foreground">
                        {index + 1}
                      </span>
                      <span className="w-10 shrink-0 font-mono text-xs">{row.id}</span>
                      <span className="flex-1 text-right text-xs font-medium tabular-nums">
                        {formatScore(row.score)}
                      </span>
                      <span className="w-14 shrink-0 text-right text-[10px] tabular-nums text-muted-foreground">
                        {formatInteger(population)}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
