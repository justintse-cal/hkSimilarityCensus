import { CrosshairIcon, XIcon } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { formatCurrency, formatDecimal, formatInteger, formatScore } from '@/lib/format'
import type { FieldDictionary, StpugFeature } from '@/lib/types'

interface DetailCardProps {
  feature: StpugFeature
  score: number | null
  isReference: boolean
  dictionary: FieldDictionary
  onSetReference: () => void
  onClear: () => void
}

function displayValue(format: 'integer' | 'decimal' | 'currency', value: unknown) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—'
  if (format === 'currency') return formatCurrency(value)
  if (format === 'decimal') return formatDecimal(value)
  return formatInteger(value)
}

export function DetailCard({
  feature,
  score,
  isReference,
  dictionary,
  onSetReference,
  onClear,
}: DetailCardProps) {
  const properties = feature.properties

  return (
    <Card size="sm">
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <CardTitle className="flex items-center gap-2">
              <span className="font-mono">{properties.stpug}</span>
              <span className="truncate font-normal text-muted-foreground">
                {properties.stpug_eng}
              </span>
            </CardTitle>
            <CardDescription>
              {isReference ? 'Reference area for this run' : 'Inspected area'}
            </CardDescription>
          </div>
          <Badge variant={isReference ? 'default' : 'outline'} className="shrink-0">
            {isReference ? 'Reference' : 'Selected'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-end justify-between gap-2">
          <div>
            <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Similarity
            </div>
            <div className="text-3xl font-semibold leading-none tabular-nums">
              {score === null ? '—' : formatScore(score)}
            </div>
          </div>
          {isReference && (
            <p className="max-w-[180px] text-right text-[10px] text-muted-foreground">
              Every score is relative to this profile.
            </p>
          )}
        </div>

        <Separator />

        <dl className="grid grid-cols-2 gap-x-3 gap-y-2">
          {dictionary.display.map((field) => (
            <div key={field.code}>
              <dt className="text-[10px] leading-tight text-muted-foreground">{field.label}</dt>
              <dd className="text-xs font-medium tabular-nums">
                {displayValue(field.format, properties[field.code])}
              </dd>
            </div>
          ))}
        </dl>

        <div className="flex items-center gap-2 pt-1">
          {!isReference && (
            <Button variant="outline" size="sm" className="flex-1" onClick={onSetReference}>
              <CrosshairIcon className="size-3.5" />
              Use as reference
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            className={isReference ? 'w-full' : ''}
            onClick={onClear}
          >
            <XIcon className="size-3.5" />
            Clear
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
