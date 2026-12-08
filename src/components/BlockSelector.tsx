import { ChevronDownIcon } from 'lucide-react'
import { useState } from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { cn } from '@/lib/utils'
import type { BlockDefinition } from '@/lib/types'

interface BlockSelectorProps {
  blocks: BlockDefinition[]
  selected: Set<string>
  weights: Record<string, number>
  onToggle: (id: string) => void
  onWeightChange: (id: string, weight: number) => void
  onAll: () => void
  onNone: () => void
}

export function BlockSelector({
  blocks,
  selected,
  weights,
  onToggle,
  onWeightChange,
  onAll,
  onNone,
}: BlockSelectorProps) {
  const [expanded, setExpanded] = useState<string | null>(null)
  const variableCount = blocks.reduce((sum, block) => sum + block.fields.length, 0)

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium">
            Attribute domains
            <Badge variant="secondary" className="h-4 px-1.5 text-[10px] tabular-nums">
              {selected.size}/{blocks.length}
            </Badge>
          </div>
          <p className="text-[10px] text-muted-foreground">
            {variableCount} census variables · adjustable domain weight
          </p>
        </div>
        <div className="flex items-center gap-0.5">
          <Button variant="ghost" size="xs" onClick={onAll}>
            All
          </Button>
          <Button variant="ghost" size="xs" onClick={onNone}>
            None
          </Button>
        </div>
      </div>

      <div className="divide-y rounded-lg ring-1 ring-foreground/10">
        {blocks.map((block) => {
          const checked = selected.has(block.id)
          const isOpen = expanded === block.id
          const weight = weights[block.id] ?? 1
          return (
            <Collapsible
              key={block.id}
              open={isOpen}
              onOpenChange={(open) => setExpanded(open ? block.id : null)}
            >
              <div className="px-2.5 py-1.5">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id={`block-${block.id}`}
                    checked={checked}
                    onCheckedChange={() => onToggle(block.id)}
                  />
                  <Label
                    htmlFor={`block-${block.id}`}
                    className="min-w-0 flex-1 cursor-pointer text-xs font-normal"
                  >
                    <span className={cn('block truncate', !checked && 'text-muted-foreground')}>
                      {block.label}
                    </span>
                    <span className="block text-[10px] text-muted-foreground">
                      {block.fields.length} variables
                    </span>
                  </Label>
                  <CollapsibleTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`${isOpen ? 'Hide' : 'Show'} ${block.label} categories`}
                    >
                      <ChevronDownIcon
                        className={cn(
                          'size-3.5 text-muted-foreground transition-transform',
                          isOpen && 'rotate-180',
                        )}
                      />
                    </Button>
                  </CollapsibleTrigger>
                </div>

                <div
                  className={cn(
                    'ml-6 mt-1 flex items-center gap-2',
                    !checked && 'opacity-50',
                  )}
                >
                  <span className="w-10 shrink-0 text-[10px] text-muted-foreground">Weight</span>
                  <Slider
                    aria-label={`${block.label} weight`}
                    min={0}
                    max={2}
                    step={0.1}
                    value={[weight]}
                    disabled={!checked}
                    onValueChange={([value]) => onWeightChange(block.id, value)}
                    className="flex-1"
                  />
                  <span className="w-8 shrink-0 text-right font-mono text-[10px] tabular-nums text-muted-foreground">
                    ×{weight.toFixed(1)}
                  </span>
                </div>
              </div>
              <CollapsibleContent>
                <div className="ml-6 border-l px-3 pb-2.5">
                  <p className="text-[10px] text-muted-foreground">{block.note}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {block.categories.map((category, index) => (
                      <Badge
                        key={`${category}-${index}`}
                        variant="outline"
                        className="h-4 max-w-full truncate px-1.5 text-[9px] font-normal text-muted-foreground"
                      >
                        {category}
                      </Badge>
                    ))}
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>
          )
        })}
      </div>
    </div>
  )
}
