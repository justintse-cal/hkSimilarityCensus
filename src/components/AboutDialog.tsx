import { InfoIcon } from 'lucide-react'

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
import { formatDate } from '@/lib/format'
import type { Snapshot } from '@/lib/types'

interface AboutDialogProps {
  snapshot: Snapshot | null
}

export function AboutDialog({ snapshot }: AboutDialogProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          <InfoIcon className="size-3.5" />
          About
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>How similarity is calculated</DialogTitle>
          <DialogDescription>
            This is a residential area-profile comparison, not a market-demand model.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 text-sm">
          <section className="space-y-1.5">
            <h3 className="text-xs font-medium">21 attribute domains · 133 variables</h3>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Each selected domain is a categorical census breakdown: age, sex, birthplace,
              ethnicity, marital status, language, education, employment, occupation, industry,
              place of work, hours, personal income, household size, household composition,
              housing type, tenure, household income, rooms and internal migration.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-xs font-medium">The score</h3>
            <ol className="list-decimal space-y-1 pl-4 text-xs leading-relaxed text-muted-foreground">
              <li>Counts in each domain are converted to within-domain shares.</li>
              <li>
                Each domain is normalised to unit length, so a two-category domain carries the
                same weight as an eleven-category domain.
              </li>
              <li>
                Similarity is the mean of the per-domain cosine similarities over the domains both
                areas have.
              </li>
              <li>The reference area scores exactly 1.000.</li>
            </ol>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Totals, medians, percentages, ratios and duplicate representations are excluded from
              the vector. They are still shown in the area details. Treating a census{' '}
              <code className="rounded bg-muted px-1">-</code> as zero and a{' '}
              <code className="rounded bg-muted px-1">**</code> as missing follows the source
              table.
            </p>
          </section>

          <Separator />

          <section className="space-y-1.5">
            <h3 className="text-xs font-medium">Data</h3>
            <p className="text-xs leading-relaxed text-muted-foreground">
              2021 Population Census (Statistics and Boundaries of Small Tertiary Planning Unit
              Groups), Census and Statistics Department, Hong Kong SAR, published through CSDI.
              211 areas, 7,411,945 residents. Boundaries are full-resolution, rounded to six
              decimal places (~0.1 m).
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Snapshot:{' '}
              {snapshot ? formatDate(snapshot.retrievedAt) : 'not recorded'} ·{' '}
              <a
                className="underline underline-offset-2 hover:text-foreground"
                href="https://www.census2021.gov.hk/en/district_profiles.html"
                target="_blank"
                rel="noreferrer"
              >
                2021 Census district profiles
              </a>{' '}
              ·{' '}
              <a
                className="underline underline-offset-2 hover:text-foreground"
                href="https://portal.csdi.gov.hk/csdi-webpage/dataset/censtatd_rcd_1635933193720_58660"
                target="_blank"
                rel="noreferrer"
              >
                CSDI dataset
              </a>
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-xs font-medium">Limitations</h3>
            <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-muted-foreground">
              <li>
                STPUGs describe residents, not spending, footfall, competitors, daytime
                population or transport access. Similar profiles do not imply similar demand.
              </li>
              <li>
                Results depend on the 211-unit geography (the modifiable areal unit problem).
                District or subunit analysis would produce different groupings.
              </li>
              <li>
                Area-level similarity does not describe individuals (the ecological fallacy).
              </li>
              <li>
                The census is a 2021 snapshot. STPUGs are built with at least 1,000 residents, but
                small subgroup percentages still carry sampling error.
              </li>
            </ul>
          </section>
        </div>
      </DialogContent>
    </Dialog>
  )
}
