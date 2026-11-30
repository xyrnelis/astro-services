# Architecture

Status: current codebase, including Stage 2 reception score impact.
Evidence: `index.html`, `src/` and `scripts/` from the supplied project archive.
Stage 1 requirements are recorded in [Stage 1](docs/specs/01-reception-detection.md).

## Application shape

```text
index.html -> src/main.js -> src/ui/app.js
                               |-> astronomy/* -> chart.positions
                               |-> domain/calculate-channels.js
                               |-> domain/calculate-with-receptions.js
                               |-> domain/find-receptions.js
                               `-> ui/render.js -> DOM
```

The app uses native browser ES modules, direct DOM updates and no frontend framework.
There is no application server, router or global client store in the reviewed source.

## Responsibilities

### Entry and UI

- `index.html`: birth form and output containers.
- `src/main.js`: initializes the application.
- `src/ui/app.js`: event handling, city selection, calculation coordination, cached reception-switch state, error and clear flows.
- `src/ui/render.js`: HTML for planet positions, mutual receptions, selected score views, rankings and detailed scoring steps.
- `src/ui/share-url.js`: birth input serialization to and from URL parameters.
- `src/styles.css`: layout, table and responsive styles.
- State is local to `initializeApp()`; the app writes results into `#positions-results` and `#results`.

### Astronomy

- `src/astronomy/geo.js`: city lookup via Open-Meteo.
- `src/astronomy/time.js`: birth-time conversion, timezone/UTC-offset handling and the cosmogram reference instant.
- `src/astronomy/chart-calculator.js`: Swiss Ephemeris, 12 object positions and house assignment for Placidus or Whole Sign from Sun sign. The UI selects the house system and supports a cosmogram using 00:00 UTC.
- `chart.positions` contains one position for each of the 12 configured planet IDs.

### Domain

- `src/domain/channels.js`: single channel catalog (`CHANNELS`), planet IDs/order and labels.
- `src/domain/chart-options.js`: supported chart modes and house-system combinations.
- `src/domain/channel-relations.js`: lookup maps and sign rulers derived from `CHANNELS`.
- `src/domain/zodiac-signs.js`: zodiac signs in longitude order, shared with astronomy.
- `src/domain/find-boundary-memberships.js`: additional sign and house memberships near boundaries.
- `src/domain/calculate-channels.js`: input validation, eight award steps, 6 x 6 numeric
  matrix, per-award events, totals, leaders and symmetry check.
- `src/domain/calculate-with-boundaries.js`: natal boundary contributions and composite score variants.
- `src/domain/score-options.js`: shared valid option keys and their decoding.
- `src/domain/calculate-with-receptions.js`: baseline and virtual-exchange score aggregation,
  reception events, score variants and precomputed ranking snapshots.
- `src/domain/find-receptions.js`: mutual domicile-by-sign reception detection from original
  chart positions and separate boundary sign configurations; see the [reception contract](docs/models/RECEPTION-CONTRACT.md).
- Each reception pair is exchanged independently in virtual positions; its events add reception points to the baseline scores.

## Current calculation flow

```text
Form submit or shared URL
  -> resolve birth instant and coordinates
  -> calculateChart(input, ephemeris)
  -> findReceptions(chart.positions)
  -> calculateWithReceptions(chart.positions, receptions)
  -> renderPositions(chart, birth, receptions)
  -> renderResults({ calculation, chart, birth })
```

## Dependency boundaries

- Astronomy produces chart data and does not depend on DOM rendering.
- Domain consumes chart positions and the channel catalog; it must not depend on UI or browser APIs.
- UI coordinates and renders results; it must not implement domain eligibility rules.
- `CHANNELS` remains the only editable source of channel/planet/sign/house assignments.
- Derived lookup structures are generated from `CHANNELS`, never independently maintained.
- Extract shared code only when existing or new callers actually import it; remove its old
  definition from the original file instead of keeping parallel implementations.
- Keep single-use predicates, normalization helpers and JSDoc types with their caller.

## Build and external services

- `scripts/build.mjs` copies `index.html`, `src/` and `public/` into `dist/`.
- `scripts/serve.mjs` runs a minimal Node HTTP server for `dist/`.
- Open-Meteo provides geocoding; Swiss Ephemeris browser resources are external.
- `./astro-icons/astro-icons.svg` contains the referenced astrology icon sprite; its source and license notices are retained under `public/astro-icons/`.
- The reviewed archive omitted `public/` and `package.json`; the user confirmed both exist.

## Related documentation

- [Planet and channel relationships](docs/models/PLANET-RELATIONS.md)
- [Reception result contract](docs/models/RECEPTION-CONTRACT.md)
- [Stage 1 specification and architectural delta](docs/specs/01-reception-detection.md)
