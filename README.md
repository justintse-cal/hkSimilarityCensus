# HK Census Similarity

A client-side proof of concept for exploring the 2021 Hong Kong Population Census by **area-profile similarity**. Pick one of the 211 Small Tertiary Planning Unit Groups (STPUGs) as a reference, run cosine similarity against its census profile, and see the result as a map gradient, a score histogram and a ranked list.

The app is a static Vite build hosted on GitHub Pages. There is no backend, no database and no API key.

## What it does

- **Reference area** — click a polygon or search by STPUG code.
- **21 attribute domains** — age, sex, birthplace, ethnicity, marital status, language, education, employment status, non-working status, occupation, industry, place of work, hours, personal income, household size, household composition, housing type, tenure, household income, rooms and internal migration.
- **Run similarity** — computes a block-weighted cosine score for all 211 areas.
- **Map gradient** — MapLibre `fill-color` driven by feature-state, with a stretched score domain by default (toggle to 0–1).
- **Histogram** — 24 bins of the score distribution, with a dashed marker at the reference (1.000) and a solid marker at the inspected area.
- **Top 10** — ranked most-similar areas, excluding the reference.
- **Area details** — population, households, median age, average household size and median household income.
- **About dialog** — method, data source, snapshot date and limitations.

## Stack

| Layer | Choice |
| --- | --- |
| Build | Vite + React + TypeScript |
| UI | Tailwind CSS v4 + shadcn/ui (Radix, Nova preset) |
| Map | MapLibre GL JS with a keyless CARTO Positron raster basemap |
| Chart | Recharts |
| Tests | Vitest |
| Hosting | GitHub Pages via GitHub Actions |

## Quick start

```bash
npm install
npm run dev
```

`npm run dev` runs a predev step that copies MapLibre's worker into `public/` (the worker is generated, not committed).

```bash
npm test        # 15 unit/data tests
npm run lint    # oxlint
npm run build   # tsc + vite build (runs prebuild worker copy)
npm run preview # serve the production build locally
```

## Data pipeline

The committed snapshot is `public/data/stpug.json` (17.4 MB, 211 features, 772,664 vertices). It is generated from the CSDI WFS layer `STPUG_21C`:

```bash
npm run data
```

The script:

1. Requests the exact WFS layer with the Hong Kong envelope filter.
2. Verifies 211 features, 211 unique STPUG codes and a total population of 7,411,945.
3. Coerces the 205 documented attributes. Many numeric values arrive as strings; `-` becomes `0`, `**` becomes `null`.
4. Rounds coordinates to six decimals (~0.1 m) and removes consecutive duplicate vertices, keeping every polygon vertex (no simplification).
5. Validates that every selected attribute block has positive support in every area.
6. Writes `public/data/stpug.json` and `public/data/snapshot.json` (retrieval time, source URL, sizes).

The raw WFS response is about 22.4 MB. Rounding and deduplication reduce it to 17.4 MB without changing the boundary resolution. Full-resolution data was chosen deliberately; the 17.4 MB file is cached by the browser after the first load.

`src/data/fields.json` is the field dictionary: 205 attributes (175 counts, 30 derived) and the 21 block definitions. It was extracted from the bilingual CSDI XLSX data dictionary. The provided `specification.html` was empty (0 bytes), so the schema and labels were reconstructed from CSDI's published XLSX/SDS metadata.

## Similarity method

Raw census columns cannot be fed to cosine directly. The 205 columns contain totals, medians, percentages, ratios and duplicate views of the same concept, and they mix universes (persons, households, working persons, students, renters, mortgagors).

The app instead uses **21 domains and 133 variables**:

1. Within each domain, counts are converted to **shares**. This handles the different universes (persons, households, workers, 5+ or 15+ populations) and makes the comparison about composition rather than size.
2. Each domain vector is **L2-normalised**, so a two-category domain (sex) carries the same weight as an eleven-category domain (industry).
3. For two areas, the score is the **mean of the per-domain cosine similarities** over the domains both areas have.
4. The reference area scores exactly `1.000`.

Excluded from the vector: totals (`t_pop`, `t_lf`, `t_wp`, `t_nwp`, `dh`), medians/averages/percentages/ratios (`adhz`, `sr`, `t_ma`, `lfpr_*`, `ma_hh`, `mmearn_*`, `dm_r`, `dmr_ir`, `fa_m`, literacy percentages, mortgage/rent ratios), and duplicate tables such as `oq_*` vs `dh_*`, `pop_*` by housing type, `dhi_e*`, and the FDH-inclusive income table. These are still available for display.

Illustrative scores for reference STPUG `111`: minimum `0.798`, median `0.947`, maximum `0.992`; STPUG `112` ranks first at `0.992`. Because scores cluster near 1, the map defaults to a stretched colour domain. The histogram always shows the full observed range.

## Interaction model

- The **first map click** sets the reference.
- **Later map clicks** inspect an area and move the solid histogram marker; they do not change the reference.
- To change the reference, use the searchable combobox or **Use as reference** in the area card.
- Changing attribute domains after a run marks the results stale; the map keeps the old colours until **Run similarity** is pressed again.
- Population size is **not** part of the similarity vector. Cosine is scale-invariant by design; population is shown in the detail card and the ranked list.

## Deploy to GitHub Pages

1. Push the repository to GitHub.
2. In **Settings → Pages**, set **Source** to **GitHub Actions**.
3. Push to `main` (or run the workflow manually).

`.github/workflows/deploy.yml` runs tests, builds `dist`, and deploys it. Vite uses `base: './'`, so the build works on a project page (`/repo-name/`) or a custom domain without configuration. The generated `dist` is about 20 MB because it includes the full-resolution data.

## Limitations

- STPUG is a **residential census geography**, not a market. Similar resident composition does not imply similar demand, spending, footfall, competitors, daytime population or transport access.
- Results depend on the 211-unit geography (the modifiable areal unit problem). District or subunit analysis would produce different groupings.
- Area-level similarity does not describe individuals (the ecological fallacy).
- The census is a **2021 snapshot**. STPUGs are formed with at least 1,000 residents, but small-subgroup percentages still carry sampling error.
- The map needs network access for CARTO/OpenStreetMap basemap tiles. The census polygons still render on the fallback background without them.
- This is a proof of concept, not a decision-support or legal-boundary product.

## Attribution

- Data: **2021 Population Census (Statistics and Boundaries of Small Tertiary Planning Unit Groups)**, Census and Statistics Department, Hong Kong SAR, published through [CSDI](https://portal.csdi.gov.hk/csdi-webpage/dataset/censtatd_rcd_1635933193720_58660). [2021 Census district profiles](https://www.census2021.gov.hk/en/district_profiles.html).
- Basemap: © OpenStreetMap contributors, © CARTO.
- Libraries: MapLibre GL JS, shadcn/ui, Radix UI, Recharts, Vite, React.

## Project structure

```
src/
  components/        map, sidebar, histogram, ranked list, dialogs
  components/ui/     shadcn/ui components
  data/fields.json   205-field dictionary and 21 block definitions
  lib/               data loading, similarity engine, formatting, constants
  App.tsx            state, reference/inspect workflow, layout
public/
  data/stpug.json    generated full-resolution snapshot
  data/snapshot.json generated retrieval metadata
  maplibre-gl-worker.mjs  generated at dev/build time (gitignored)
scripts/
  fetch-data.mjs     WFS fetch, normalise, validate, write
  copy-maplibre-worker.mjs
.github/workflows/deploy.yml
```
