import { Card, CardContent } from '@/components/ui/card'
import { Slider } from '@/components/ui/slider'
import { SCORE_GRADIENT } from '@/lib/constants'
import { formatScore } from '@/lib/format'
import type { ScoreDomain } from '@/lib/similarity'

interface LegendProps {
  domain: ScoreDomain
  threshold: number
  visibleCount: number
  totalCount: number
  onThresholdChange: (value: number) => void
}

export function Legend({
  domain,
  threshold,
  visibleCount,
  totalCount,
  onThresholdChange,
}: LegendProps) {
  return (
    <Card
      size="sm"
      className="absolute bottom-4 left-4 z-10 w-60 bg-background/95 shadow-md backdrop-blur"
    >
      <CardContent className="space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs font-medium">Similarity</span>
          <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
            {formatScore(domain.min)}–{formatScore(domain.max)}
          </span>
        </div>
        <div
          className="h-2 w-full rounded-full ring-1 ring-foreground/10"
          style={{ backgroundImage: SCORE_GRADIENT }}
        />
        <div className="flex justify-between text-[10px] text-muted-foreground">
          <span>less similar</span>
          <span>more similar</span>
        </div>
        <div className="space-y-1.5 border-t pt-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[11px]">Minimum score</span>
            <span className="font-mono text-[10px] tabular-nums">
              ≥ {formatScore(threshold)}
            </span>
          </div>
          <Slider
            aria-label="Minimum similarity to show on the map"
            min={domain.min}
            max={domain.max}
            step={0.001}
            value={[Math.min(Math.max(threshold, domain.min), domain.max)]}
            onValueChange={([value]) => onThresholdChange(value)}
            disabled={domain.max <= domain.min}
          />
          <div className="text-[10px] tabular-nums text-muted-foreground">
            {visibleCount} of {totalCount} areas shown
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
