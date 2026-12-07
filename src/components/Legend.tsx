import { Card, CardContent } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { SCORE_GRADIENT } from '@/lib/constants'
import { formatScore } from '@/lib/format'
import type { ScoreDomain } from '@/lib/similarity'

interface LegendProps {
  domain: ScoreDomain
  stretch: boolean
  onStretchChange: (value: boolean) => void
}

export function Legend({ domain, stretch, onStretchChange }: LegendProps) {
  return (
    <Card
      size="sm"
      className="absolute bottom-4 left-4 z-10 w-56 bg-background/95 shadow-md backdrop-blur"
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
        <div className="flex items-center justify-between gap-2 border-t pt-2">
          <Label htmlFor="stretch-scale" className="text-[11px] font-normal">
            Stretch to range
          </Label>
          <Switch
            id="stretch-scale"
            size="sm"
            checked={stretch}
            onCheckedChange={onStretchChange}
          />
        </div>
      </CardContent>
    </Card>
  )
}
