import { ExternalLinkIcon, InfoIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import { formatDate, formatInteger } from '@/lib/format'
import type { Snapshot } from '@/lib/types'

interface AboutDialogProps {
  snapshot: Snapshot | null
}

const METHOD_STEPS = [
  'Counts in each domain are converted to within-domain shares.',
  'Each domain is normalised to unit length, so a two-category domain carries the same weight as an eleven-category domain.',
  'Similarity is the mean of the per-domain cosine similarities over the domains both areas have.',
  'The reference area scores exactly 1.',
]

const DOMAINS =
  'age, sex, birthplace, ethnicity, marital status, language, education, employment, occupation, industry, place of work, hours, personal income, household size, household composition, housing type, tenure, household income, rooms and internal migration'

function Section({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      {children}
    </section>
  )
}

export function AboutDialog({ snapshot }: AboutDialogProps) {
  const facts = [
    { label: 'Areas', value: formatInteger(snapshot?.featureCount ?? 211) },
    { label: 'Residents', value: formatInteger(snapshot?.totalPopulation ?? 7_411_945) },
    { label: 'Domains', value: formatInteger(snapshot?.blockCount ?? 21) },
    { label: 'Variables', value: formatInteger(snapshot?.variableCount ?? 133) },
  ]

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          <InfoIcon className="size-3.5" />
          About
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] gap-5 overflow-y-auto sm:max-w-xl">
        <DialogHeader className="gap-1.5">
          <DialogTitle className="text-lg">How similarity is calculated</DialogTitle>
          <DialogDescription className="text-[13px] leading-relaxed">
            A demographic profile comparison across 211 census areas in Hong Kong.
          </DialogDescription>
        </DialogHeader>

        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {facts.map((fact) => (
            <div key={fact.label} className="rounded-lg bg-muted/60 px-3 py-2">
              <dt className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                {fact.label}
              </dt>
              <dd className="text-sm font-semibold tabular-nums text-foreground">{fact.value}</dd>
            </div>
          ))}
        </dl>

        <Section title="Attribute domains">
          <p className="text-[13px] leading-relaxed text-foreground/80">
            Every selected domain is a categorical census breakdown: {DOMAINS}. Each domain can be
            weighted, and domains with a weight of zero are left out of the score.
          </p>
        </Section>

        <Section title="The score">
          <ol className="space-y-2">
            {METHOD_STEPS.map((step, index) => (
              <li key={step} className="flex gap-2.5">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary">
                  {index + 1}
                </span>
                <span className="text-[13px] leading-relaxed text-foreground/80">{step}</span>
              </li>
            ))}
          </ol>
          <p className="rounded-md bg-muted/60 px-3 py-2 text-[12px] leading-relaxed text-foreground/75">
            Totals, medians, percentages, ratios and duplicate representations are excluded from the
            vector, but are still shown in the area details. A census{' '}
            <code className="rounded bg-background px-1 py-0.5 font-mono text-[11px]">-</code> is read
            as zero and a{' '}
            <code className="rounded bg-background px-1 py-0.5 font-mono text-[11px]">**</code> as
            missing, following the source table.
          </p>
        </Section>

        <Separator />

        <Section title="Data">
          <p className="text-[13px] leading-relaxed text-foreground/80">
            2021 Population Census (Statistics and Boundaries of Small Tertiary Planning Unit
            Groups), Census and Statistics Department, Hong Kong SAR, published through CSDI.
            Boundaries are full-resolution, rounded to six decimal places (~0.1 m).
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px]">
            <span className="text-muted-foreground">
              Retrieved{' '}
              <span className="font-medium text-foreground">
                {snapshot ? formatDate(snapshot.retrievedAt) : 'not recorded'}
              </span>
            </span>
            <a
              className="inline-flex items-center gap-1 font-medium text-foreground underline decoration-muted-foreground/40 underline-offset-2 hover:decoration-foreground"
              href="https://www.census2021.gov.hk/en/district_profiles.html"
              target="_blank"
              rel="noreferrer"
            >
              2021 Census district profiles
              <ExternalLinkIcon className="size-3" />
            </a>
            <a
              className="inline-flex items-center gap-1 font-medium text-foreground underline decoration-muted-foreground/40 underline-offset-2 hover:decoration-foreground"
              href="https://portal.csdi.gov.hk/csdi-webpage/dataset/censtatd_rcd_1635933193720_58660"
              target="_blank"
              rel="noreferrer"
            >
              CSDI dataset
              <ExternalLinkIcon className="size-3" />
            </a>
          </div>
        </Section>
      </DialogContent>
    </Dialog>
  )
}
