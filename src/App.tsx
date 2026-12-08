import { MapIcon, PlayIcon, SlidersHorizontalIcon, SparklesIcon } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { AboutDialog } from '@/components/AboutDialog'
import { AttributeBreakdown } from '@/components/AttributeBreakdown'
import { BlockSelector } from '@/components/BlockSelector'
import { DetailCard } from '@/components/DetailCard'
import { Histogram } from '@/components/Histogram'
import { Legend } from '@/components/Legend'
import { LoadingOverlay } from '@/components/LoadingOverlay'
import { MapPanel } from '@/components/MapPanel'
import { ProfilePanel } from '@/components/ProfilePanel'
import { TopList } from '@/components/TopList'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import dictionaryJson from '@/data/fields.json'
import { loadData } from '@/lib/data'
import { formatDate, formatInteger } from '@/lib/format'
import { computeSimilarities, scoreDomain, topSimilar, type SimilarityMap } from '@/lib/similarity'
import type { FieldDictionary, Snapshot, StpugCollection } from '@/lib/types'

const dictionary = dictionaryJson as unknown as FieldDictionary

const DEFAULT_WEIGHTS = Object.fromEntries(
  dictionary.blocks.map((block) => [block.id, 1]),
) as Record<string, number>

export default function App() {
  const [collection, setCollection] = useState<StpugCollection | null>(null)
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)

  const [selectedBlocks, setSelectedBlocks] = useState<Set<string>>(
    () => new Set(dictionary.blocks.map((block) => block.id)),
  )
  const [weights, setWeights] = useState<Record<string, number>>(() => ({ ...DEFAULT_WEIGHTS }))
  const [referenceId, setReferenceId] = useState<string | null>(null)
  const [inspectedId, setInspectedId] = useState<string | null>(null)
  const [scores, setScores] = useState<SimilarityMap | null>(null)
  const [dirty, setDirty] = useState(false)
  const [threshold, setThreshold] = useState<number | null>(null)
  const [tab, setTab] = useState('setup')

  useEffect(() => {
    let cancelled = false

    loadData(() => {})
      .then((loaded) => {
        if (cancelled) return
        setCollection(loaded.collection)
        setSnapshot(loaded.snapshot)
        setLoading(false)
      })
      .catch((cause: unknown) => {
        if (cancelled) return
        setError(cause instanceof Error ? cause.message : 'Unknown loading error')
        setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [reloadToken])

  const features = useMemo(() => collection?.features ?? [], [collection])

  const featuresById = useMemo(
    () => new Map(features.map((feature) => [feature.properties.stpug, feature])),
    [features],
  )

  const reference = referenceId ? (featuresById.get(referenceId) ?? null) : null
  const inspected = inspectedId ? (featuresById.get(inspectedId) ?? null) : null

  const activeBlocks = useMemo(
    () => dictionary.blocks.filter((block) => selectedBlocks.has(block.id)),
    [selectedBlocks],
  )

  const selectedVariableCount = activeBlocks.reduce(
    (sum, block) => sum + block.fields.length,
    0,
  )
  const totalWeight = activeBlocks.reduce((sum, block) => sum + (weights[block.id] ?? 1), 0)

  const scoreValues = useMemo(() => (scores ? [...scores.values()] : []), [scores])
  const domain = useMemo(() => scoreDomain(scoreValues, true), [scoreValues])
  const effectiveThreshold =
    threshold === null ? domain.min : Math.min(domain.max, Math.max(domain.min, threshold))
  const visibleCount = useMemo(
    () => scoreValues.filter((score) => score >= effectiveThreshold).length,
    [scoreValues, effectiveThreshold],
  )
  const ranked = useMemo(
    () => (scores && referenceId ? topSimilar(scores, referenceId, 10) : []),
    [scores, referenceId],
  )
  const inspectedScore =
    inspectedId && scores ? (scores.get(inspectedId) ?? null) : null

  const handleSetReference = useCallback((id: string) => {
    setReferenceId(id)
    setInspectedId(null)
    setScores(null)
    setDirty(false)
    setThreshold(null)
    setTab('setup')
  }, [])

  const handleSelect = useCallback(
    (id: string) => {
      // Until a similarity run exists, every map click (re)sets the reference.
      if (!scores) {
        handleSetReference(id)
        return
      }

      setInspectedId(id)
      setTab('results')
    },
    [scores, handleSetReference],
  )

  const handleClear = useCallback(() => {
    setReferenceId(null)
    setInspectedId(null)
    setScores(null)
    setDirty(false)
    setThreshold(null)
    setTab('setup')
  }, [])

  const handleRetry = useCallback(() => {
    setLoading(true)
    setError(null)
    setReferenceId(null)
    setInspectedId(null)
    setScores(null)
    setDirty(false)
    setThreshold(null)
    setTab('setup')
    setReloadToken((token) => token + 1)
  }, [])

  const markDirty = useCallback(() => {
    if (scores) setDirty(true)
  }, [scores])

  const handleToggleBlock = useCallback(
    (id: string) => {
      setSelectedBlocks((current) => {
        const next = new Set(current)
        if (next.has(id)) next.delete(id)
        else next.add(id)
        return next
      })
      markDirty()
    },
    [markDirty],
  )

  const handleWeightChange = useCallback(
    (id: string, weight: number) => {
      setWeights((current) => ({ ...current, [id]: weight }))
      markDirty()
    },
    [markDirty],
  )

  const handleAll = useCallback(() => {
    setSelectedBlocks(new Set(dictionary.blocks.map((block) => block.id)))
    markDirty()
  }, [markDirty])

  const handleNone = useCallback(() => {
    setSelectedBlocks(new Set())
    markDirty()
  }, [markDirty])

  const handleRun = useCallback(() => {
    if (!reference || activeBlocks.length === 0 || totalWeight <= 0) return
    setScores(computeSimilarities(reference, features, activeBlocks, weights))
    setDirty(false)
    setThreshold(null)
    setTab('results')
  }, [reference, features, activeBlocks, weights, totalWeight])

  const handleClearInspected = useCallback(() => {
    if (inspectedId === referenceId) handleClear()
    else setInspectedId(null)
  }, [inspectedId, referenceId, handleClear])

  const hint = !reference
    ? 'Click an area to set the reference'
    : !scores
      ? 'Reference set — choose domains and run'
      : !inspected
        ? 'Click any area to inspect its score'
        : null

  const profileFeature = inspected ?? reference

  return (
    <div className="min-h-svh bg-background">
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur">
        <div className="flex h-14 items-center gap-3 px-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <MapIcon className="size-4" />
            </div>
            <div>
              <h1 className="text-sm font-semibold leading-tight">HK Census Similarity</h1>
              <p className="text-[10px] leading-tight text-muted-foreground">
                2021 Population Census · 211 Small TPU Groups
              </p>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            <AboutDialog snapshot={snapshot} />
          </div>
        </div>
      </header>

      <main className="grid lg:grid-cols-[minmax(0,1fr)_400px]">
        <section className="relative h-[55svh] min-h-[360px] lg:h-[calc(100svh-3.5rem)] lg:min-h-0">
          <MapPanel
            data={collection}
            scores={scores}
            domain={domain}
            threshold={effectiveThreshold}
            referenceId={referenceId}
            inspectedId={inspectedId}
            onSelect={handleSelect}
          />

          {!loading && !error && scores && (
            <Legend
              domain={domain}
              threshold={effectiveThreshold}
              visibleCount={visibleCount}
              totalCount={scoreValues.length}
              onThresholdChange={setThreshold}
            />
          )}

          {!loading && !error && hint && (
            <div className="pointer-events-none absolute inset-x-0 top-4 flex justify-center px-4">
              <div className="rounded-full bg-background/95 px-3 py-1.5 text-[11px] shadow-sm ring-1 ring-foreground/10">
                {hint}
              </div>
            </div>
          )}

          {(loading || error) && (
            <LoadingOverlay error={error} onRetry={handleRetry} />
          )}
        </section>

        <aside className="border-t bg-background lg:h-[calc(100svh-3.5rem)] lg:overflow-y-auto lg:border-l lg:border-t-0">
          <div className="p-4">
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="setup">
                  <SlidersHorizontalIcon className="size-3.5" />
                  Setup
                </TabsTrigger>
                <TabsTrigger value="results" disabled={!scores}>
                  <SparklesIcon className="size-3.5" />
                  Results
                </TabsTrigger>
              </TabsList>

              <TabsContent value="setup" className="mt-4 space-y-4">
                <Card size="sm">
                  <CardHeader>
                    <CardTitle>Reference area</CardTitle>
                    <CardDescription>
                      Click any area on the map to set the reference. After a similarity run,
                      clicks inspect areas instead.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {reference ? (
                      <div className="flex items-center justify-between gap-2 rounded-md bg-muted/60 px-2.5 py-2">
                        <div className="min-w-0">
                          <div className="truncate text-xs font-medium">
                            {reference.properties.stpug}
                          </div>
                          <div className="text-[10px] text-muted-foreground">
                            Population {formatInteger(Number(reference.properties.t_pop))}
                          </div>
                        </div>
                        <Button variant="ghost" size="xs" onClick={handleClear}>
                          Clear
                        </Button>
                      </div>
                    ) : (
                      <p className="text-[10px] leading-relaxed text-muted-foreground">
                        No reference yet — click a polygon on the map to set one.
                      </p>
                    )}
                  </CardContent>
                </Card>

                <BlockSelector
                  blocks={dictionary.blocks}
                  selected={selectedBlocks}
                  weights={weights}
                  onToggle={handleToggleBlock}
                  onWeightChange={handleWeightChange}
                  onAll={handleAll}
                  onNone={handleNone}
                />

                <Card size="sm">
                  <CardContent className="space-y-2">
                    <Button
                      size="lg"
                      className="w-full"
                      onClick={handleRun}
                      disabled={
                        !reference || activeBlocks.length === 0 || totalWeight <= 0 || loading
                      }
                    >
                      <PlayIcon className="size-4" />
                      Run similarity
                    </Button>
                    <div className="flex items-start justify-between gap-2 text-[10px] leading-relaxed text-muted-foreground">
                      <span>
                        {activeBlocks.length} domains · {selectedVariableCount} variables · weight{' '}
                        {totalWeight.toFixed(1)}
                      </span>
                      {dirty && (
                        <Badge
                          variant="outline"
                          className="border-amber-300 bg-amber-50 text-amber-800"
                        >
                          Run again
                        </Badge>
                      )}
                    </div>
                    {!reference && (
                      <p className="text-[10px] text-muted-foreground">
                        Click an area on the map to set the reference.
                      </p>
                    )}
                    {reference && activeBlocks.length === 0 && (
                      <p className="text-[10px] text-muted-foreground">
                        Select at least one attribute domain.
                      </p>
                    )}
                    {reference && activeBlocks.length > 0 && totalWeight <= 0 && (
                      <p className="text-[10px] text-muted-foreground">
                        Give at least one selected domain a weight above zero.
                      </p>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="results" className="mt-4 space-y-4">
                {dirty && (
                  <div className="flex items-center justify-between gap-2 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[10px] text-amber-900">
                    <span>Parameters changed. These scores are stale.</span>
                    <Button variant="ghost" size="xs" onClick={() => setTab('setup')}>
                      Setup
                    </Button>
                  </div>
                )}

                {scores && reference ? (
                  <>
                    <Histogram
                      scores={scoreValues}
                      referenceLabel={reference.properties.stpug}
                      inspectedLabel={inspected ? inspected.properties.stpug : null}
                      inspectedScore={inspectedScore}
                    />

                    {inspected ? (
                      <DetailCard
                        feature={inspected}
                        score={inspectedScore ?? (inspected.properties.stpug === referenceId ? 1 : null)}
                        isReference={inspected.properties.stpug === referenceId}
                        dictionary={dictionary}
                        onSetReference={() => handleSetReference(inspected.properties.stpug)}
                        onClear={handleClearInspected}
                      />
                    ) : (
                      <Card size="sm">
                        <CardContent className="py-2 text-xs text-muted-foreground">
                          Click an area on the map or in the ranked list to inspect its score.
                        </CardContent>
                      </Card>
                    )}

                    {inspected && inspected.properties.stpug !== referenceId && (
                      <AttributeBreakdown
                        reference={reference}
                        target={inspected}
                        blocks={activeBlocks}
                        weights={weights}
                      />
                    )}

                    <TopList
                      rows={ranked}
                      featuresById={featuresById}
                      inspectedId={inspectedId}
                      onInspect={handleSelect}
                    />

                    {profileFeature && (
                      <ProfilePanel
                        feature={profileFeature}
                        dictionary={dictionary}
                        isReference={profileFeature.properties.stpug === referenceId}
                      />
                    )}
                  </>
                ) : (
                  <Card size="sm">
                    <CardContent className="py-2 text-xs text-muted-foreground">
                      Select a reference and run similarity to see the distribution.
                    </CardContent>
                  </Card>
                )}
              </TabsContent>
            </Tabs>

            <footer className="mt-6 border-t pt-3 text-[10px] leading-relaxed text-muted-foreground">
              <p>
                Data: 2021 Population Census, Census and Statistics Department, via CSDI.
                {snapshot
                  ? ` Snapshot ${formatDate(snapshot.retrievedAt)}.`
                  : ' Snapshot date not recorded.'}
              </p>
              <p className="mt-1">
                Demographic profile similarity. Full-resolution boundaries, rounded to 6 decimal
                places.
              </p>
            </footer>
          </div>
        </aside>
      </main>
    </div>
  )
}
