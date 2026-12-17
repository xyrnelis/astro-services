# Current Architecture: Astro Services

Status: current source structure, including reusable presentation components.
Scoped verification is recorded in the owning implementation plan; detailed
visual checks remain manual.

## Product runtime

- SvelteKit 3 and Svelte 5 organize the client UI and prerendered pages.
- `src/routes/+layout.svelte` creates one `ChartSession` per SSR request / client
  layout instance; tools can reuse its chart results across route navigation.
- `ChartSession` also owns the natal selection foundation through read-only
  `selectedObjectId` and `selectObject(id)`. Its response setter enforces the
  [response lifetime](docs/specs/07-natal-chart-wheel.md#functional-requirements)
  without adding a global store or transport fields. Selection controls remain planned.
- `src/routes/+page.svelte` preserves the primary calculator route (`/`).
- `src/lib/components/channels/` owns the interactive form, score settings,
  positions panel, personality core and score results.
- `BirthForm` owns city-search feedback and request invalidation separately
  from the calculation status held by `ChartSession`.
- `src/lib/presentation/render.js` owns view-only award and position
  markup helpers. `ChannelResults` adapts the selected result to two data-driven
  chart components and a selection-driven award detail panel in one responsive
  row. It observes available content width to stack complete rows when needed. The obsolete
  matrix/summary markup, rendering entry point and exclusive styles have been removed under [F-13](docs/specs/09-channel-presentation.md#retired-matrix-and-summaries-f-13).
  Charts and details consume one selected result. Profile draft edits, chart selection and themes do not score; a changed active save invokes the scorer once.
- `ConstellationChart` renders the [channel radar](docs/specs/08-channel-radar-ui.md)
  from display data. `ChannelsApp` supplies screen visibility through
  `ChannelResults`; response identity scopes its entrance independently of settings.
- `src/lib/presentation/icons.js` owns SVG strings and references to static
  assets, separated from domain and astronomy data.
- `src/lib/presentation/share-url.js` preserves the existing URL parameters.
- `src/lib/presentation/natal-wheel-geometry.ts` derives unit-circle zodiac and
  timed house sectors, angle rays and canonical object anchors from a completed
  response. Cosmograms omit house/angle geometry. This tested foundation is
  not yet connected to a wheel component; layout and interaction remain planned.
- `src/styles.css` and `static/` own theme tokens, local fonts, CSS, symbols and third-party notices.
- Shared presentation components own non-sticky workspace navigation, brand
  geometry, `Checkbox`, `HelpButton`, `SelectField`, `FieldFeedback` and `OptionGroup`. They consume
  presentation props; feature components retain session access and rules.
- `presentation/patterns/` owns shared control sizes, responsive vertical spacing, field/panel surfaces,
  compact controls, default small-control styling, informational text/symbol sizing and chart selection treatments. Chart geometry
  and icon dimensions remain local to the reusable chart components.
  [`vertical-spacing.css`](src/lib/presentation/patterns/vertical-spacing.css) groups editable spacing roles and viewport presets; `--spacing-mode` identifies the active preset in DevTools.
- `SiteStarfield` renders the persistent fixed-star backdrop during SSR and
  hydration. The root layout hides its stars after the active Entry Canvas's
  first paint and restores them on stop; its gradient remains mounted.
  `src/styles.css` owns the shared `sky-*` palette roles.
- `EntryZodiacAnimation` wraps the isolated `entry-zodiac-canvas.ts` renderer;
  `entry-zodiac-reference.js` adapts the supplied v7 particle geometry, drawing and mesh logic.
  The root layout mounts it for visible Entry with motion allowed. A layout-local
  `presentation/entry-background.svelte.ts` controller receives visibility from
  `ChannelsApp`; the root owns preference subscriptions and activation readiness.
- `presentation/asset-path.js` and `vite.config.ts` share the configured `BASE_PATH` for public assets and static subpath deployment.

## Calculation Core

The headless calculation tree is `src/lib/calculation/`:

- `domain/` owns existing catalogues, scoring functions, reception/boundary
  detection, options, matrix/ranking computation and Personality Core.
- `astronomy/chart-calculator.js` normalizes provider results into stable chart
  positions and houses; `astronomy/time.js` resolves birth instants.
- `use-cases/calculate-natal.js` coordinates the full calculation. It receives
  its ephemeris provider explicitly and imports no browser, Svelte, network or
  SVG dependencies. It returns JSON-serializable chart/birth data, fixed observations and Core,
  without channel scores.
- See [the provider contract](docs/models/EPHEMERIS-PROVIDER.md) for units,
  source attribution, error semantics and replacement rules.
- Existing approved calculations remain specified by [specifications](docs/specs/)
  and the [selected-result model](docs/models/CHANNEL-SELECTED-RESULT.md).

The core is not a microservice and has no separate deployment yet. It can be
imported by another Node application and tested with mocked providers. A future
server needs to implement the same provider port and transport DTOs.

## Application boundary

```text
SvelteKit route and components
    -> ChartSession (per app layout)
    -> application/calculation-client.ts (lazy import)
    -> adapters/calculation/local-calculation-gateway.js
    -> calculation/use-cases/calculate-natal.js
       -> astronomy/chart-calculator.js -> ephemeris port
       -> domain/*
    -> adapters/ephemeris/swiss-browser.js (current provider)
```

`application/contracts.ts` declares `CalculationRequest`,
`CalculationResponse` and the `CalculationGateway` interface. It is the contract
used by the UI. The calculation core does not import it. An HTTP gateway may be
added later without changing the route-level contract; neither the network
endpoint nor server compute is implemented in this version. All user data is
currently calculated locally, except city lookup and Swiss resources.

`ChartSession` also owns the [selected channel lifecycle](docs/models/CHANNEL-SELECTED-RESULT.md#lifecycle): a saved profile, chart revision and current selected result per layout. Active Channels visibility and profile saves invoke the local domain scorer without the gateway or provider. Scoring failures use the shared terminal reporter; stale chart/profile work is discarded. Charts and explanations consume the selected result. Natal calculation performs astronomy once and contains no channel scoring or variant maps; Core variants remain separate.

`application/calculation-failure.js` handles active calculation failures for both
manual and shared-input submissions. It owns field-error classification, the
generic terminal status and one browser-local diagnostic record; the form applies
returned field feedback and focus. [Calculation Gateway](docs/models/CALCULATION-GATEWAY.md#calculation-errors-in-the-ui)
owns the reporting contract. Provider/core validation stays at its existing boundary.

## Provider and execution isolation

- `adapters/ephemeris/swiss-browser.js` holds Swiss-specific body IDs, WASM
  initialization, CDN URLs and the ready-provider cache. In-flight bootstrap
  and ephemeris-file retry/cancellation use `adapters/async-operation.js`.
  The [retry policy](docs/plans/retry-policy-follow-up.md) owns active limits
  and exclusions.
- `adapters/city/geo.js` handles Open-Meteo outside the core. City GET retries,
  deadlines and concurrent subscriptions use the same shared operation layer;
  form edits, replacement searches, selection, reset and destruction cancel
  obsolete work while epoch checks prevent late feedback.
- Providers return raw numerical longitudes and mode-specific chart geometry.
  The core validates coordinates, cusps and angles before publishing a chart;
  the [provider contract](docs/models/EPHEMERIS-PROVIDER.md) owns the detailed checks
  and independent timed solar angle path. It rejects hidden house substitution.
- The current `local-calculation-gateway.js` uses a provider loader. Tests may
  inject an alternative provider without importing or loading Swiss WASM.
- No Web Worker or HTTP calculation provider has been implemented. Both require
  separate performance, cancellation and serialisation decisions.

## Build and deployment

- `vite.config.ts` uses the SvelteKit 3 Vite integration.
- `npm run build` uses adapter-auto, supporting Vercel and other recognized
  platforms. Public route `/` is prerendered by `src/routes/+layout.ts`.
- `npm run build:static` selects adapter-static for standalone hosting.
- SvelteKit 3 requires Node.js >=22.17 and TypeScript 6. Dependencies are
  installed and locked in `package-lock.json`; adapter-auto 10 supports this Kit version.
- `static/NOTICE.html`, `static/LICENSE`, `static/astro-icons/` and `LICENSE` preserve project and
  third-party licensing information.

## Testing

- Headless Node tests remain under `test/`. Selected-channel tests compare all
  507 frozen configurations with approved differences; natal tests preserve
  fixed observations and all eight Core options without a legacy calculator.
- Entry renderer tests cover seeded geometry, graph evolution, pointer behavior,
  Canvas operations, local glyph loading and compiled-wrapper disposal. Fake
  Canvas calls do not verify painted appearance or browser frame timing.
- `test/calculation-boundaries.test.js` checks a swapped provider, JSON output
  and the core's runtime independence.
- `test/result-settings.test.js` verifies grouped control dependencies and help;
  chart explanation and renderer tests verify event content and values.
- `test/app-svelte.test.js` verifies compiled client hydration and SSR, workspace
  tabs, chart values and detail selection, theme/session isolation, form and
  sharing lifecycles, and cached score combinations for cosmograms and both
  timed house systems.
  Its JSDOM harness checks SSR/hydration, background activation and cleanup with
  controlled media, Canvas and local SVG boundaries, without network access.
  Visual browser checks remain separate.
- `npm run build` and `npm run build:static` pass. Local adapter-auto output
  does not verify a hosting platform. `npm run check` passes with
  zero errors and warnings; browser smoke tests and deployment checks remain pending.

## Presentation theme support (source added; runtime unverified)

`src/lib/presentation/theme.svelte.ts` owns a layout-scoped `ThemeController`, separate from `ChartSession`. The root layout provides it through context and synchronizes its selected ID to the document root. `src/app.html` supplies the initial dark selection. `src/styles.css` owns the shared initial palette and local font faces.

The [design specification](docs/specs/04-design-system.md#functional-requirements) owns required behavior; the [theme architecture](docs/plans/07-design-system-implementation.md#theme-architecture) owns implementation details and verification limits. Both framework build modes pass. The compiled Svelte/JSDOM integration test verifies hydration, isolated theme selection and preservation of DOM/session state. Visual browser checks remain pending; see the plan for limits.

## Planned channel migration

[Feature-09](docs/plans/11-channel-calculation-implementation.md) implements selected-domain scoring, session lifecycle and profile-driven presentation under the [selected-result contract](docs/models/CHANNEL-SELECTED-RESULT.md). Its award traversal and ranking helpers keep profile-specific scoring separate from fixed observations/Core. Legacy channel calculators, variant maps, session options and render selectors are retired. Browser and performance acceptance remain later checks.
