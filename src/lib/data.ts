import type { Snapshot, StpugCollection } from './types'

const DATA_PATH = `${import.meta.env.BASE_URL}data/stpug.json`
const SNAPSHOT_PATH = `${import.meta.env.BASE_URL}data/snapshot.json`

export interface LoadProgress {
  loaded: number
  total: number
}

export interface LoadedData {
  collection: StpugCollection
  snapshot: Snapshot | null
}

export async function loadData(onProgress: (progress: LoadProgress) => void): Promise<LoadedData> {
  let snapshot: Snapshot | null = null
  try {
    const response = await fetch(SNAPSHOT_PATH, { cache: 'no-cache' })
    if (response.ok) snapshot = (await response.json()) as Snapshot
  } catch {
    // Snapshot metadata is optional; the data file is still usable.
  }

  const response = await fetch(DATA_PATH, { signal: AbortSignal.timeout(120_000) })
  if (!response.ok) {
    throw new Error(`Could not load the census dataset (HTTP ${response.status}).`)
  }

  const headerLength = Number(response.headers.get('content-length') ?? 0)
  const total = snapshot?.outputBytes ?? (Number.isFinite(headerLength) ? headerLength : 0)

  let collection: StpugCollection
  if (response.body) {
    const reader = response.body.getReader()
    const chunks: BlobPart[] = []
    let loaded = 0

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (value) {
        chunks.push(value)
        loaded += value.byteLength
        onProgress({ loaded, total })
      }
    }

    onProgress({ loaded, total })
    collection = JSON.parse(await new Blob(chunks).text()) as StpugCollection
  } else {
    collection = (await response.json()) as StpugCollection
  }

  if (collection.features.length !== 211) {
    throw new Error(`Expected 211 areas, received ${collection.features.length}.`)
  }

  return { collection, snapshot }
}
