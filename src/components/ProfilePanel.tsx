import {
  ChevronDownIcon,
  GraduationCapIcon,
  HomeIcon,
  UsersIcon,
  WalletIcon,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import { formatCurrency, formatDecimal, formatInteger } from '@/lib/format'
import type { BlockDefinition, FieldDictionary, StpugFeature } from '@/lib/types'
import { cn } from '@/lib/utils'

interface ProfilePanelProps {
  feature: StpugFeature
  dictionary: FieldDictionary
  isReference: boolean
}

const CATEGORY_COLORS = [
  '#1d4ed8',
  '#0891b2',
  '#0f766e',
  '#65a30d',
  '#ca8a04',
  '#ea580c',
  '#be123c',
  '#7c3aed',
  '#64748b',
  '#0f172a',
  '#a16207',
]

function numeric(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

interface CategoryRow {
  label: string
  count: number
  share: number
}

function categoryRows(block: BlockDefinition, properties: StpugFeature['properties']): CategoryRow[] {
  const counts = block.fields.map((code) => numeric(properties[code]))
  const total = counts.reduce((sum, count) => sum + count, 0)
  return block.categories.map((label, index) => ({
    label,
    count: counts[index] ?? 0,
    share: total > 0 ? (counts[index] ?? 0) / total : 0,
  }))
}

interface ShareTooltipProps {
  active?: boolean
  payload?: { payload: CategoryRow }[]
}

function ShareTooltip({ active, payload }: ShareTooltipProps) {
  if (!active || !payload?.length) return null
  const row = payload[0].payload
  return (
    <div className="rounded-md border bg-popover px-2 py-1 text-[11px] text-popover-foreground shadow-md">
      <div className="font-medium">{row.label}</div>
      <div className="text-muted-foreground">
        {formatInteger(row.count)} · {(row.share * 100).toFixed(1)}%
      </div>
    </div>
  )
}

function CategoryBars({
  block,
  properties,
}: {
  block: BlockDefinition
  properties: StpugFeature['properties']
}) {
  const rows = categoryRows(block, properties)
  const total = rows.reduce((sum, row) => sum + row.count, 0)
  const height = Math.max(96, rows.length * 18)

  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <span className="text-[11px] font-medium">{block.label}</span>
        <span className="text-[10px] tabular-nums text-muted-foreground">
          n = {formatInteger(total)}
        </span>
      </div>
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 34, left: 0, bottom: 0 }}>
            <XAxis type="number" hide domain={[0, 1]} />
            <YAxis
              type="category"
              dataKey="label"
              width={98}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 8.5 }}
              tickFormatter={(value: string) =>
                value.length > 20 ? `${value.slice(0, 19)}…` : value
              }
            />
            <Tooltip content={<ShareTooltip />} cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }} />
            <Bar dataKey="share" fill="#2563eb" radius={[0, 2, 2, 0]} barSize={7}>
              <LabelList
                dataKey="share"
                position="right"
                formatter={(value) => `${(Number(value) * 100).toFixed(1)}%`}
                style={{ fontSize: 9, fill: '#475569' }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

function PopulationPyramid({
  ageBlock,
  sexBlock,
  properties,
}: {
  ageBlock: BlockDefinition
  sexBlock: BlockDefinition
  properties: StpugFeature['properties']
}) {
  const ageCounts = ageBlock.fields.map((code) => numeric(properties[code]))
  const ageTotal = ageCounts.reduce((sum, count) => sum + count, 0)
  const male = numeric(properties[sexBlock.fields[0]])
  const female = numeric(properties[sexBlock.fields[1]])
  const sexTotal = male + female

  const rows = ageBlock.categories.map((band, index) => {
    const share = ageTotal > 0 ? (ageCounts[index] ?? 0) / ageTotal : 0
    return {
      band,
      male: -(share * (sexTotal > 0 ? male / sexTotal : 0.5) * 100),
      female: share * (sexTotal > 0 ? female / sexTotal : 0.5) * 100,
      count: ageCounts[index] ?? 0,
    }
  })
  const maxAbs = Math.max(...rows.flatMap((row) => [Math.abs(row.male), row.female]), 1)

  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <span className="text-[11px] font-medium">Population pyramid</span>
        <span className="text-[10px] text-muted-foreground">
          {formatInteger(sexTotal)} persons
        </span>
      </div>
      <div className="h-[150px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
            <CartesianGrid horizontal={false} strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis
              type="number"
              domain={[-maxAbs, maxAbs]}
              tickCount={5}
              tickFormatter={(value: number) => `${Math.abs(value).toFixed(0)}%`}
              tick={{ fontSize: 9 }}
              stroke="var(--muted-foreground)"
            />
            <YAxis
              type="category"
              dataKey="band"
              width={46}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 9 }}
            />
            <ReferenceLine x={0} stroke="var(--border)" />
            <Tooltip
              formatter={(value) => `${Math.abs(Number(value)).toFixed(1)}%`}
              cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }}
            />
            <Bar dataKey="male" name="Male" fill="#2563eb" barSize={7} radius={[2, 0, 0, 2]} />
            <Bar dataKey="female" name="Female" fill="#db2777" barSize={7} radius={[0, 2, 2, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-1 flex justify-center gap-4 text-[10px] text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <span className="size-2 rounded-[2px] bg-blue-600" /> Male
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="size-2 rounded-[2px] bg-pink-600" /> Female
        </span>
      </div>
      <p className="mt-1 text-[9px] leading-relaxed text-muted-foreground">
        Age bands split by the area&apos;s overall sex ratio.
      </p>
    </div>
  )
}

function allocateCells(rows: CategoryRow[], cells = 100): number[] {
  const exact = rows.map((row) => row.share * cells)
  const counts = exact.map((value) => Math.floor(value))
  let remainder = cells - counts.reduce((sum, value) => sum + value, 0)

  const order = exact
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((left, right) => right.fraction - left.fraction)

  for (const entry of order) {
    if (remainder <= 0) break
    counts[entry.index] += 1
    remainder -= 1
  }

  const result: number[] = []
  counts.forEach((count, index) => {
    for (let cell = 0; cell < count; cell += 1) result.push(index)
  })
  return result
}

function Pictogram({
  block,
  properties,
}: {
  block: BlockDefinition
  properties: StpugFeature['properties']
}) {
  const rows = categoryRows(block, properties)
  const cells = allocateCells(rows)
  const total = rows.reduce((sum, row) => sum + row.count, 0)

  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <span className="text-[11px] font-medium">{block.label}</span>
        <span className="text-[10px] tabular-nums text-muted-foreground">
          n = {formatInteger(total)}
        </span>
      </div>
      <div
        className="grid grid-cols-10 gap-[2px]"
        role="img"
        aria-label={`${block.label} composition, each square is one percent of households`}
      >
        {cells.map((categoryIndex, index) => (
          <span
            key={index}
            className="aspect-square rounded-[1px]"
            style={{ backgroundColor: CATEGORY_COLORS[categoryIndex % CATEGORY_COLORS.length] }}
          />
        ))}
      </div>
      <div className="mt-2 space-y-0.5">
        {rows.map((row, index) => (
          <div key={`${row.label}-${index}`} className="flex items-center gap-1.5 text-[10px]">
            <span
              className="size-2 shrink-0 rounded-[2px]"
              style={{ backgroundColor: CATEGORY_COLORS[index % CATEGORY_COLORS.length] }}
            />
            <span className="min-w-0 flex-1 truncate text-muted-foreground">{row.label}</span>
            <span className="shrink-0 tabular-nums">{(row.share * 100).toFixed(1)}%</span>
            <span className="w-12 shrink-0 text-right tabular-nums text-muted-foreground">
              {formatInteger(row.count)}
            </span>
          </div>
        ))}
      </div>
      <p className="mt-1 text-[9px] text-muted-foreground">Each square ≈ 1% of households.</p>
    </div>
  )
}

const THEMES = [
  { id: 'people', label: 'Population & age', icon: UsersIcon, blocks: ['age', 'sex', 'birthplace', 'ethnicity', 'marital', 'language', 'migration'] },
  { id: 'households', label: 'Households & housing', icon: HomeIcon, blocks: ['household_size', 'household_composition', 'housing_type', 'tenure', 'rooms'] },
  { id: 'work', label: 'Education & work', icon: GraduationCapIcon, blocks: ['education', 'employment', 'nonworking', 'occupation', 'industry', 'workplace', 'hours'] },
  { id: 'income', label: 'Income', icon: WalletIcon, blocks: ['personal_income', 'household_income'] },
] as const

function formatMetric(format: 'integer' | 'decimal' | 'currency', value: unknown): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—'
  if (format === 'currency') return formatCurrency(value)
  if (format === 'decimal') return formatDecimal(value)
  return formatInteger(value)
}

export function ProfilePanel({ feature, dictionary, isReference }: ProfilePanelProps) {
  const [openTheme, setOpenTheme] = useState<string | null>('people')
  const properties = feature.properties
  const blockById = useMemo(
    () => new Map(dictionary.blocks.map((block) => [block.id, block])),
    [dictionary.blocks],
  )

  const ageBlock = blockById.get('age')
  const sexBlock = blockById.get('sex')
  const housingBlock = blockById.get('housing_type')
  const population = numeric(properties.t_pop)
  const households = numeric(properties.dh)
  const aged65 = population > 0 ? numeric(properties.age_5) / population : 0
  const publicRental = households > 0 ? numeric(properties.dh_pub) / households : 0

  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>Area profile</CardTitle>
        <CardDescription>
          {isReference ? 'Reference' : 'Selected'} area {feature.properties.stpug} · all census
          variables by theme
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-2 gap-1.5">
          {dictionary.display.map((field) => (
            <div key={field.code} className="rounded-md bg-muted/60 px-2 py-1.5">
              <div className="text-[9px] leading-tight text-muted-foreground">{field.label}</div>
              <div className="text-xs font-medium tabular-nums">
                {formatMetric(field.format, properties[field.code])}
              </div>
            </div>
          ))}
          <div className="rounded-md bg-muted/60 px-2 py-1.5">
            <div className="text-[9px] leading-tight text-muted-foreground">Aged 65+</div>
            <div className="text-xs font-medium tabular-nums">
              {(aged65 * 100).toFixed(1)}%
            </div>
          </div>
          <div className="rounded-md bg-muted/60 px-2 py-1.5">
            <div className="text-[9px] leading-tight text-muted-foreground">Public rental</div>
            <div className="text-xs font-medium tabular-nums">
              {(publicRental * 100).toFixed(1)}%
            </div>
          </div>
        </div>

        <div className="divide-y rounded-lg ring-1 ring-foreground/10">
          {THEMES.map((theme) => {
            const isOpen = openTheme === theme.id
            const Icon = theme.icon
            return (
              <Collapsible
                key={theme.id}
                open={isOpen}
                onOpenChange={(open) => setOpenTheme(open ? theme.id : null)}
              >
                <CollapsibleTrigger asChild>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 px-2.5 py-2 text-left transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none"
                  >
                    <Icon className="size-3.5 shrink-0 text-muted-foreground" />
                    <span className="flex-1 text-xs font-medium">{theme.label}</span>
                    <span className="text-[9px] text-muted-foreground">
                      {theme.blocks.length} domains
                    </span>
                    <ChevronDownIcon
                      className={cn(
                        'size-3.5 text-muted-foreground transition-transform',
                        isOpen && 'rotate-180',
                      )}
                    />
                  </button>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="space-y-3 px-2.5 pb-3">
                    {theme.id === 'people' && ageBlock && sexBlock && (
                      <PopulationPyramid
                        ageBlock={ageBlock}
                        sexBlock={sexBlock}
                        properties={properties}
                      />
                    )}
                    {theme.id === 'households' && housingBlock && (
                      <Pictogram block={housingBlock} properties={properties} />
                    )}
                    {theme.blocks
                      .filter((id) => {
                        if (theme.id === 'people' && (id === 'age' || id === 'sex')) return false
                        if (theme.id === 'households' && id === 'housing_type') return false
                        return true
                      })
                      .map((id) => {
                        const block = blockById.get(id)
                        if (!block) return null
                        return <CategoryBars key={id} block={block} properties={properties} />
                      })}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
