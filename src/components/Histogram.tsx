import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { HISTOGRAM_BINS } from '@/lib/constants'
import { formatScore } from '@/lib/format'
import { buildHistogram, type HistogramBin } from '@/lib/similarity'

interface HistogramProps {
  scores: number[]
  referenceLabel: string
  inspectedLabel: string | null
  inspectedScore: number | null
}

function median(values: number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((left, right) => left - right)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2
}

interface HistogramTooltipProps {
  active?: boolean
  payload?: { payload: HistogramBin }[]
}

function HistogramTooltip({ active, payload }: HistogramTooltipProps) {
  if (!active || !payload?.length) return null
  const bin = payload[0].payload
  return (
    <div className="rounded-md border bg-popover px-2 py-1 text-[11px] text-popover-foreground shadow-md">
      <div className="font-medium tabular-nums">
        {formatScore(bin.start)} – {formatScore(bin.end)}
      </div>
      <div className="text-muted-foreground">
        {bin.count} {bin.count === 1 ? 'area' : 'areas'}
      </div>
    </div>
  )
}

export function Histogram({
  scores,
  referenceLabel,
  inspectedLabel,
  inspectedScore,
}: HistogramProps) {
  const bins = buildHistogram(scores, HISTOGRAM_BINS)
  const medianScore = median(scores)
  const min = bins[0]?.start ?? 0
  const max = bins[bins.length - 1]?.end ?? 1
  const domainMin = max - min < 1e-6 ? min - 0.01 : min
  const domainMax = max - min < 1e-6 ? max + 0.01 : max

  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>Similarity distribution</CardTitle>
        <CardDescription>
          Cosine similarity to {referenceLabel} · {scores.length} areas
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="h-[170px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={bins} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis
                dataKey="mid"
                type="number"
                domain={[domainMin, domainMax]}
                tickCount={5}
                tickFormatter={(value: number) => value.toFixed(2)}
                tick={{ fontSize: 10 }}
                stroke="var(--muted-foreground)"
              />
              <YAxis
                width={34}
                allowDecimals={false}
                tick={{ fontSize: 10 }}
                stroke="var(--muted-foreground)"
              />
              <Tooltip
                content={<HistogramTooltip />}
                cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }}
              />
              <Bar dataKey="count" fill="#94a3b8" radius={[2, 2, 0, 0]} maxBarSize={12} />
              <ReferenceLine
                x={medianScore}
                stroke="#ea580c"
                strokeDasharray="4 3"
                strokeWidth={2}
              />
              {inspectedScore !== null && (
                <ReferenceLine x={inspectedScore} stroke="#0f172a" strokeWidth={2} />
              )}
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0 w-4 border-t-2 border-dashed border-orange-600" />
            Median {formatScore(medianScore)}
          </span>
          {inspectedScore !== null ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0 w-4 border-t-2 border-slate-900" />
              {inspectedLabel ?? 'Selected'} {formatScore(inspectedScore)}
            </span>
          ) : (
            <span>Click an area to mark its score.</span>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
