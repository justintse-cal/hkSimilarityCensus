import { ChevronsUpDownIcon } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { formatInteger } from '@/lib/format'
import type { StpugFeature } from '@/lib/types'

interface ReferencePickerProps {
  features: StpugFeature[]
  value: string | null
  onChange: (id: string) => void
  disabled?: boolean
}

export function ReferencePicker({ features, value, onChange, disabled }: ReferencePickerProps) {
  const [open, setOpen] = useState(false)
  const selected = useMemo(
    () => features.find((feature) => feature.properties.stpug === value) ?? null,
    [features, value],
  )

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className="h-9 w-full justify-between gap-2 px-3 font-normal"
        >
          {selected ? (
            <span className="flex min-w-0 items-center gap-2">
              <span className="font-mono text-xs">{selected.properties.stpug}</span>
              <span className="truncate text-xs text-muted-foreground">
                {selected.properties.stpug_eng}
              </span>
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">Select a reference area</span>
          )}
          <ChevronsUpDownIcon className="size-3.5 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 max-w-[calc(100vw-2rem)] p-0">
        <Command>
          <CommandInput placeholder="Search by STPUG code…" />
          <CommandList>
            <CommandEmpty>No area found.</CommandEmpty>
            <CommandGroup>
              {features.map((feature) => {
                const id = feature.properties.stpug
                return (
                  <CommandItem
                    key={id}
                    value={`${id} ${feature.properties.stpug_eng}`}
                    data-checked={value === id}
                    onSelect={() => {
                      onChange(id)
                      setOpen(false)
                    }}
                  >
                    <span className="font-mono text-xs">{id}</span>
                    <span className="truncate">{feature.properties.stpug_eng}</span>
                    <span className="ml-auto text-[10px] tabular-nums text-muted-foreground">
                      {formatInteger(Number(feature.properties.t_pop))}
                    </span>
                  </CommandItem>
                )
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
