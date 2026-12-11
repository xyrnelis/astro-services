# Architecture Migration: SvelteKit and Calculation Core

Status: source migration produced 2026-12-11. Both production build modes pass; type checking has zero errors. Accessibility warnings and browser validation remain.

## Approved scope

- SvelteKit 3 / Svelte 5 UI with reusable session state.
- Independent, provider-neutral Calculation Core.
- Local calculation gateway; alternative HTTP/backend execution remains future.
- Preserve current calculations, Russian labels and input URL schema.
- Preserve third-party license notices, test fixtures and current CSS/icons.

## Completed source changes

- Moved domain and astronomy modules into `src/lib/calculation/`.
- Extracted Swiss browser initialization into `src/lib/adapters/ephemeris/`.
- Introduced `calculateNatal(request, provider)` as a headless workflow.
- Implemented `LocalCalculationGateway` with injectable engine loader.
- Added `CalculationGateway` TypeScript types and lazy local client entry.
- Created SvelteKit route, layout-scoped `ChartSession`, Svelte input form,
  independent score/core settings and view components.
- Moved display-only SVG strings out of the core. Award event `reason` is now
  plain Russian text; the presentation renderer reconstructs SVG from event
  metadata. Mathematical score values, variant selection and event identity
  retain their previous semantics.
- Preserved complicated matrix/detail HTML renderer as a presentation adapter;
  future component extraction is optional and should be covered by UI tests.
- Initially retained the old DOM controller and HTML fixture for regression
  tests. These were later removed after compiled active-Svelte coverage replaced
  the retired-controller tests.

## Verification completed

- Dependencies installed with adapter-auto 10; generated the lockfile.
- All 98 Node tests pass, as do `npm run build` and `npm run build:static`.

- Executed Node tests for the core and the new architecture boundaries.
- Compared existing fixed calculation fixtures using the preserved tests.
- Confirmed the calculation workflow can use a mocked provider and serialize
  output without SVG HTML or browser globals.

## Not yet verified

- `npm run check` passes with two result-help accessibility warnings. Shared-URL boundary annotations resolved the birth-form type errors without runtime changes; all four URL tests pass. Browser E2E remains pending.
- Swiss CDN/WASM loading through the deployed browser bundle.
- Navigation, mobile sizing, focus behavior and tooltips in a real browser.
- Deployment in Vercel and static hosting.

## Minimum handoff checks

1. Install Node >=22.17 and run `npm install` in a connected environment.
2. Commit generated `package-lock.json` and use `npm ci` on CI.
3. Run `npm run check`, `npm test` and `npm run build`.
4. Open `/`, exercise a timed chart, cosmogram and every house system.
5. Load a shared URL, compare all score variant keys and Personality Core.
6. Verify accessibility help controls, clear/recalculate, city search and icons.
7. Check complete Swiss and icon license notices in the deployed artifact.

See [architecture](../../ARCHITECTURE.md), [provider contract](../models/EPHEMERIS-PROVIDER.md)
and [gateway contract](../models/CALCULATION-GATEWAY.md).
