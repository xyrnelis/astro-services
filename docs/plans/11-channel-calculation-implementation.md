# Plan 11: Feature-09 Channel Calculation Migration

Status: Implementation stages and verification are complete. The corrected full benchmark on 2026-12-16 recorded one TC-L07 timing exception, resolved by the focused event-key optimization and rerun below. Physical-device touch and user visual review remain waived for this handoff, without a claim that they were performed. This is the single implementation plan for Feature-09.

## Scope and owners

Replace runtime channel variant precomputation with one selected-profile calculation, ten scoring steps, structured award facts and a school-settings editor. Preserve natal astronomy, fixed observations, Personality Core and existing presentation outside this feature.

Requirements and contracts remain in their owning documents:

- [Base arithmetic](../specs/09-channel-calculation.md), [profile and lifecycle](../specs/09-channel-settings.md).
- [Boundary scoring](../specs/09-channel-boundaries.md), [reception scoring](../specs/09-channel-receptions.md).
- [Fixed observations](../specs/09-chart-observations.md), [Personality Core](../specs/05-personality-core-calculation.md).
- [Selected-result contract](../models/CHANNEL-SELECTED-RESULT.md), [current result contract](../models/CHANNEL-CALCULATION-RESULT.md), [gateway](../models/CALCULATION-GATEWAY.md).
- [Presentation delta](../specs/09-channel-presentation.md), [existing presentation](../specs/06-channel-charts-and-compact-entry.md), [radar](../specs/08-channel-radar-ui.md).
- [Acceptance and compatibility](../specs/09-channel-tests.md), including its linked numerical fixtures.
- [Terminal error handling](../specs/08-calculation-error-handling.md), [current architecture](../../ARCHITECTURE.md), [code style](../../CODE_STYLE.md).

Plan number 11 follows the existing plan 10; Feature-09 identifies the specification family, not the plan sequence. Do not renumber completed plans or the Feature-09 specifications.

## Verified starting boundaries

This inventory describes the pre-migration starting point; delivery sections below record its replacement.

- `src/lib/calculation/use-cases/calculate-natal.js` resolves birth input, calculates astronomy, detects fixed memberships/receptions and computes both channel variants and Core.
- `src/lib/calculation/domain/calculate-channels.js` owns the eight-step baseline and ranking. `calculate-with-boundaries.js`, `calculate-with-receptions.js` and `calculate-combined.js` add supplemental variants; `score-options.js` defines their keys.
- `src/lib/application/chart-session.svelte.ts` owns response lifetime and existing option selection per layout. Beginning a calculation and terminal failure clear the response; Core options are independent.
- `src/lib/components/channels/ChannelResults.svelte` selects variants through `src/lib/presentation/render.js`, supplies both charts and formats selected details. Hidden matrix/summary consumers existed at migration start and were removed under F-13.
- `src/lib/application/calculation-failure.js` is the shared reporting boundary. Preserve cancellation and obsolete-request checks in the client, gateway and form.

## Invariants and exclusions

- Preserve the Minsk-noon cosmogram convention, selected house system, exact coordinates, timed angles, provider contract and birth metadata.
- Preserve fixed observation/Core orbs and conjunction rules, Core counts and formatting, and natal reception lists. Channel-specific membership policy must not change these paths.
- Preserve palettes, spacing, Entry/background lifecycles, chart selection, radar scaling/entrance and accessibility. Channel settings cannot rerun astronomy or redraw a natal wheel.
- Reuse canonical catalogs, pair IDs and ranking logic. Do not infer identity or scores from formatted reasons.
- No server, worker, persistent birth-data cache, extra selectable compatibility preset, ephemeris model change or unrelated UI cleanup.
- Keep existing runtime contracts valid until their consumers migrate. Documentation changes do not authorize every implementation stage; approve one independently verifiable stage at a time.

## Decision gates

Resolve each decision in its owning document before implementing affected behavior:

- F-15 resolved: approved facts, indexes and ordering are owned by the [selected-result contract](../models/CHANNEL-SELECTED-RESULT.md), implemented in Stage 2 and integrated through Stages 3–4.
- F-11 resolved: accepted received-position headers and boundary-qualification lines are owned by [reception presentation](../specs/09-channel-receptions.md#approved-reception-headers-f-11), rendered in Stage 4.
- F-12 resolved: accepted reason templates are owned by [presentation](../specs/09-channel-presentation.md#approved-reason-wording-f-12). This decision does not authorize Stage 4 implementation.
- F-13 resolved: [retire matrix/summary presentation](../specs/09-channel-presentation.md#retired-matrix-and-summaries-f-13). The removal includes commented markup and live renderer dependencies; numerical score matrices and rankings remain.
- F-14 resolved: the [accepted benchmark setup](../specs/09-channel-tests.md#accepted-benchmark-setup-f-14) defines environments, fixed dataset, profiles, warm-up and samples. TC-L07 timing targets passed; evidence is recorded below.

These decisions do not block capturing the existing baseline. Do not invent missing values or delete a consumer to avoid a decision.

## Implementation sequence

### 1. Capture the migration baseline

Inspect every runtime consumer of `variants`, `boundaryVariants`, `combinedVariants` and option keys, including hidden views and tests. Capture deterministic old matrices, row totals, rankings and exact per-phase events using fixed chart facts. Record fixed observation and Core outputs as regression expectations.

Use UC-06 compatibility settings, not school defaults. Cover the 12 reception, 12 boundary and 144 combined configurations, plus both modes off. Preserve only fixtures and comparison helpers needed for the migration; do not create a second runtime calculator or task register.

Verification: current focused domain and chart-explanation tests pass; baseline fixtures reproduce current results before changed expectations are introduced. No production behavior changes in this stage.

#### Stage 1 delivery

Captured from source revision `217becac121998f56bfb956ead7413f1e4ac253c`, before Feature-09 runtime changes:

- [Frozen fixtures](../../test/fixtures/channel-migration-baseline-v1.json): three synthetic charts covering interior solar placements, dense sign/cusp boundaries with wraparound and multiple reception configurations, and narrow unequal houses with exact/inclusive cusp thresholds. These are scoring fixtures, not astronomical reference charts.
- Each chart captures both modes off, all 12 reception-only, 12 boundary-only and 144 combined configurations: 507 configurations overall. Matrices, row totals, rankings, all legacy metadata, ordered events, repeated awards and empty groups are retained exactly.
- Fixed memberships, natal/boundary reception lists and all eight Core variants are frozen for each chart. The dense fixture retains M-01 and mixed post-exchange step gates under the old behavior; no target-rule expectations have replaced them.
- [Comparison tests](../../test/channel-migration-baseline.test.js) compare every configuration and fixed output. At capture, a test-only encoder interned repeated values/events losslessly. The retained [decoder](../../test/fixtures/channel-migration-baseline.js) restores each named legacy variant for exact-event comparisons without scoring. Natal events remain in `snapshot.base.calculation.events`; supplemental phase ownership remains in boundary/reception groups, including `boundaryEvents`.

Verified consumer inventory (paths below are relative to `src/lib/` unless prefixed with `test/`):

- `calculation/domain/calculate-combined.js` produces all three maps using the existing boundary/reception factories and `score-options.js`. The standalone `calculate-with-boundaries.js` and `calculate-with-receptions.js` exports also produce maps for tests; `calculate-channels.js` owns the shared baseline and ranking.
- `calculation/use-cases/calculate-natal.js` eagerly produces the maps. `adapters/calculation/local-calculation-gateway.js` passes the response through; `application/contracts.ts` currently types the channel result as `unknown`.
- `application/chart-session.svelte.ts` owns enabled flags, four-bit option objects/keys and their resets. `components/channels/ResultSettings.svelte` edits them; `presentation/option-settings.ts` supplies labels and help.
- `components/channels/ChannelResults.svelte` calls `presentation/render.js`'s `selectResultView`. Both charts consume the selected matrix/totals; `renderChannelBody` consumes selected groups and natal `baseEvents` for details. Reusable charts do not read variant maps.
- At Stage 1 capture, hidden matrix/summary markup, the `legacyMatrix` derivation and `renderMatrixParts` remained in `ChannelResults.svelte`. `renderResults` selected variants and rendered matrix, summary and details for tests. This obsolete presentation was later removed under F-13; retained detail tests now use the current detail renderer.
- Direct map/selection assertions live in `test/calculate-combined.test.js`, `test/calculate-with-boundaries.test.js`, `test/calculate-with-receptions.test.js`, `test/render.test.js`, `test/channel-chart-explanations.test.js`, `test/calculation-boundaries.test.js` and `test/app-svelte.test.js`. `test/result-settings.test.js` verifies option dependencies. The new comparison test adds the frozen configuration coverage.
- Core's separate three-bit `variants` contract remains in `calculate-personality-core.js`, `PersonalityCore.svelte`, session Core state and Core/explanation/application tests. It is excluded from channel-map retirement. `test/natal-wheel-geometry.test.js` explicitly verifies geometry does not consume score variants.

Verification: all new baseline comparisons passed, as did focused domain, fixed-observation/Core, chart-explanation, settings and gateway tests. `npm run check` reported zero errors/warnings; `npm run build:static` and `node scripts/verify-static-build.mjs` passed (23 root-path assets and license). Documentation links/anchors, line limits, table absence and `git diff --check` passed.

The expanded Stage 1 test run had one existing failure in `test/render.test.js`: `keeps Roman house symbols proportionate at 16, 20, and 24 pixels` expects a literal 22px rule in `src/styles.css`. Both files matched the source revision; no production files changed in Stage 1. This historical style failure is outside Feature-09 scope and excluded from this handoff; no fix or passing rerun is claimed. Browser, performance and subpath acceptance belong to later stages. Stage 2 was pending at that handoff; its delivery is recorded below.

### 2. Implement the selected calculator and profile

F-15 is resolved and Stage 2 implementation was approved. Define the profile and selected-result interfaces at the existing application/domain boundaries using the approved contract. Implement a pure chart-facts/profile calculator with structured events and shared aggregation/ranking. Extend the existing source-row loop without adding steps 9/10 to the legacy variant generator.

Implement natal steps 1–10 and the profile-aware conjunction predicate first, then natal-boundary, ordinary-reception and post-exchange-boundary phases. Reuse eligibility helpers where suitable, keeping channel-specific orbs and expanded memberships separate from fixed observation inputs. Preserve independent triggers and reception configurations.

Use existing domain modules where responsibility fits. Extract only helpers with concrete consumers; do not create unused wrappers or duplicate catalogs. Keep the existing application on its old runtime path until the new calculator is verified.

Verification: exact event provenance, cell/row totals and rankings for new arithmetic; threshold, wraparound, narrow-house, gate and same-channel fixtures. Compare against stage 1 and account individually for the specified UC-06 compatibility exceptions. Core and fixed observation outputs remain identical.

#### Stage 2 delivery

- [Selected calculator](../../src/lib/calculation/domain/score-channels.js) and its [interfaces](../../src/lib/calculation/domain/channel-selected-result.ts) implement the approved selected-result contract. [Profile defaults and validation](../../src/lib/calculation/domain/channel-profile.js) implement BR-07/11 without adding a compatibility preset to runtime code.
- `calculate-channels.js` now exposes one shared award traversal. The selected calculator enables steps 9/10 and profile conjunctions; legacy calls still use their original eight steps and exact output. Channel-specific memberships and supplemental phases do not change fixed observations, Core, astronomy or natal orchestration.
- [Compatibility tests](../../test/channel-selected-compatibility.test.js) compare all 507 frozen configurations, exact normalized events and preserved relative order, cells, row/overall totals and rankings. BR-24 instance exclusions and BR-25/26 post-exchange step-gate removals are accounted separately. No additional membership differences occur on these charts at compatibility orbs; expanded/narrow-house memberships have independent numerical checks.
- [Selected-rule tests](../../test/score-channels.test.js) verify new arithmetic, geometry thresholds/wraparound, independent triggers, same-channel/dependency gates, isolated receptions, stationary post-exchange effects, empty groups, immutable inputs and index/provenance coverage. No long display reasons are generated by the selected calculator.
- At the Stage 2 handoff, application integration, settings UI, legacy-map retirement and performance/browser acceptance remained later stages. Session integration is recorded in Stage 3 below; presentation migration was pending at that handoff. F-11–F-14 were open then.

Verification: all 21 new selected-rule/compatibility tests passed, including the 507 configuration comparisons. Focused legacy domain, fixed-observation/Core, chart-explanation, baseline and gateway regressions passed. `npm run check` reported zero errors/warnings; `npm run build:static` and `node scripts/verify-static-build.mjs` passed (23 root-path assets and license). Links/anchors, English prose, table absence, the 200-line limit and tracked/new-file whitespace checks passed. The Stage 1 CSS-test failure remained outside this stage; it was not rerun or changed. Browser, performance and subpath acceptance were not performed in Stage 2. Stage 3 required separate approval at that handoff.

### 3. Add application state and result lifecycle

Extend `contracts.ts` and `chart-session.svelte.ts` with saved profile, chart revision and current selected result. Separate draft and presentation state. Implement scoring at first Channels opening and changed-profile save while active; defer while closed and reuse unchanged identity.

Keep the saved profile in application memory according to FR-08. Begin, clear and terminal failure remove derived channel results with the session response; successful natal calculation publishes a new revision. Shared-URL restoration initializes the school profile without changing URL parameters.

Route scoring failures through existing terminal reporting and stale-work checks. Preserve generic error text, one diagnostic without birth data, response clearing and disabled Channels. No alternate channel error screen or retry policy.

Verification: session isolation, revision invalidation, clear/failure/retry, URL restoration and call counters. No channel settings action invokes the provider, natal calculation or Core; presentation actions invoke no scoring.

#### Stage 3 delivery

- [Application contracts](../../src/lib/application/contracts.ts) and [ChartSession](../../src/lib/application/chart-session.svelte.ts) now expose the saved profile, chart revision and selected result. Saved settings are immutable snapshots; drafts remain caller-owned until a validated save. The existing natal response contract is unchanged.
- Channels visibility triggers first scoring and reuses the result on return. Changed saves score once while active or invalidate/defer while closed; unchanged/invalid saves do not score. Begin, clear and terminal failure discard derived results; successful publications get a new revision. The saved profile survives these transitions in layout memory.
- `ChannelsApp.svelte` forwards active visibility and clears it on unmount. `BirthForm.svelte` initializes school defaults on shared restoration without adding URL fields. Legacy charts/settings still read variants until Stage 4; natal precomputation remains until Stage 5.
- Scoring uses the shared terminal reporter in [calculation-failure.js](../../src/lib/application/calculation-failure.js), retaining generic status, one filtered diagnostic and response clearing. Chart/profile/epoch checks discard obsolete results and errors; existing form/provider cancellation checks are unchanged.
- [Session tests](../../test/chart-session.test.js) verify call counts, isolation, drafts, invalidation, retry, shared reset and stale work. [Compiled-screen tests](../../test/app-svelte.test.js) verify tab reuse, URL/natal preservation, restoration into an existing layout and unmount behavior. These are local compiled/DOM checks, not real-browser acceptance.

Verification: focused session, terminal-error, shared-URL, existing-settings and compiled-screen tests passed, including seven new session cases and two added screen scenarios. `npm run check` reported zero errors/warnings. Root and `/astro-services` static builds passed; asset verification checked 23 assets and the license for each path. Documentation links/anchors, English prose, table absence, the 200-line limit, `git diff --check` and new-file whitespace checks passed. Real-browser/performance acceptance and the full suite were not run; the earlier unrelated CSS assertion remains outside this stage. Stage 4 implementation was pending at that handoff; F-13 governed hidden consumers and F-14 governed performance acceptance.

### 4. Integrate charts, explanations and settings

F-11/F-12 are resolved and Stage 4 implementation was approved. Adapt `ChannelResults.svelte`, `ResultSettings.svelte`, existing shared controls and `render.js` to the same selected result. Preserve source/segment selection, response-scoped selection lifetime, existing charts and radar behavior. Format only selected explanations from structured facts.

Implement the profile draft, validation, save/cancel/reset/copy, dependencies, exact labels/help and non-Placidus warning under the settings specification. Preserve existing Core controls and all unrelated presentation.

F-13 removal is delivered before the remaining Stage 4 work: the commented matrix/summary block, component wiring, unused renderers and exclusive styles are removed. At this handoff, explanation tests used `renderChannelBody`; Stage 5 later migrated them to the selected renderer. Obsolete table-formatting checks were removed. Preserve the absence of these retired views.

Verification for the remaining Stage 4 work: chart/detail totals and every source-target filter agree with the ledger; draft/cancel/copy/help cause zero scoring calls, changed save causes one, unchanged save causes zero. Check all specified help interactions and disabled dependencies.

F-13 cleanup verification: retained renderer/detail, compiled-screen and settings checks passed. The known unrelated Roman-symbol CSS assertion was explicitly skipped. `npm run check` reported zero errors/warnings; root and `/astro-services` static builds and asset verification passed (23 assets and license each). Documentation links/anchors, English prose, table absence, the 200-line limit and whitespace checks passed. No real-browser or full-suite run was performed in that cleanup.

#### Stage 4 delivery

- `ChannelResults.svelte` reads only `session.selectedChannelResult` for both charts, scores and details. Response-scoped source/target selection and the radar response key are preserved across saves. `renderSelectedChannelBody` formats only the current selection from ledger references, including steps 9/10, F-11 headers, F-12 reasons and empty groups.
- `ResultSettings.svelte` owns a temporary draft; shared `OptionGroup` controls display all 26 settings with three editable orbs and exactly 15 approved help entries. Saved profiles remain separate. Save/cancel/reset/copy, dependency resets, validation, the non-Placidus warning and focus return are implemented. Core controls remain independent.
- `option-settings.ts` owns labels, help, dependencies and readable clipboard serialization. Copy uses saved settings, includes inactive values and the actual house system, excludes birth data/scores, and reports clipboard failure without scoring. Touch-pointer entry does not activate desktop hover help.
- [Selected explanation checks](../../test/channel-selected-explanations.test.js) match every source/target to ledger events and totals. [Editor checks](../../test/result-settings.test.js) cover all help interactions, gates, numeric precision/stepping, drafts, saved copy, clipboard failure and call counts. Compiled screen regressions preserve Core, chart/detail selection, themes, navigation and existing calculation recovery.
- Application consumers no longer select variant maps. At the Stage 4 handoff, legacy natal precomputation, option state and compatibility-only formatting/selection helpers remained for Stage 5 retirement; they are not a second application scoring path.

Verification: editor, selected explanation and compiled-screen checks passed, as did focused session, error, URL and domain regressions, including all 507 compatibility configurations. The known unrelated Roman-symbol CSS assertion was explicitly skipped. `npm run check` reported zero errors/warnings; root and `/astro-services` static builds and verification of 23 assets plus license passed. Documentation links/anchors, English prose, table absence, the 200-line limit and whitespace checks passed. No full-suite or real-browser run was performed. Manual checks remain: physical keyboard/touch help, narrow wrapping, save/cancel focus and user visual review. At that handoff, performance acceptance awaited F-14 and Stage 5 required separate approval.

### 5. Retire variant precomputation

Only after stages 2–4 pass, remove channel variant generation from `calculate-natal.js` and migrate its response type and gateway together. Retain chart, birth metadata, fixed observations and Core. Confirm every discovered runtime consumer uses the selected result before removing obsolete option keys and variant code.

Keep captured baseline fixtures and meaningful regression assertions. Replace tests tied solely to removed runtime internals with behavioral checks; keep enough fixture evidence to explain intended compatibility differences without maintaining a production legacy path.

Verification: no runtime variant-map consumers remain; a natal calculation performs astronomy once and no channel scoring until needed. Existing cancellation, error handling, Core, cosmogram, timed-angle and share-URL behavior pass focused regressions.

### Stage 5 delivery

- Natal orchestration and the typed local gateway now return chart/birth metadata, fixed observations and all eight Core variants without the channel `result` field. There is no channel scoring during natal calculation.
- Removed legacy combined/reception/boundary calculators, four-bit runtime option keys, unused session channel options and old detail/variant selectors. The selected scorer retains the shared award traversal and ranking helpers.
- Kept frozen fixtures and their decoder. All 507 configurations still compare against the selected calculator with approved differences. Original matrix, independent awards and explanation checks now call the selected path; redundant cache-construction suites are retired. Natal fixture checks independently preserve observations/Core and assert one astronomy call.
- Focused domain, session, compiled app/editor, explanation, gateway, cancellation, error, Core, geometry, chart and URL checks passed. The known unrelated Roman-symbol CSS assertion was explicitly skipped. `npm run check` reported zero errors/warnings; root and `/astro-services` static builds and verification of 23 assets plus license passed. Documentation links/anchors, English prose, table absence, the 200-line limit and tracked/new-file whitespace checks passed. No full-suite or real-browser run was performed.

### 6. Complete verification and documentation handoff

- [x] Domain, compatibility and lifecycle checks, including all 507 captured configurations.
- [x] Static checks, adapter-auto build, root/subpath static builds and asset/license verification.
- [x] Chrome performance, keyboard/mouse, responsive, native clipboard and touch-emulation checks executed; help defects and the scoring overrun corrected and rechecked as recorded below.
- [x] Documentation, local links/anchors, Markdown limits and whitespace checks.
- [x] Physical-device touch and user visual review: waived by the user on 2026-12-16; closed without being performed.

The full suite was not required or run. The previously recorded unrelated Roman-symbol CSS assertion is excluded from Feature-09 acceptance; it is not represented as fixed or passed. Further verification is warranted only by a relevant change or a new defect.

#### Benchmark harness reference

- Run `node scripts/benchmark-channels.mjs` from the repository root, then open its printed loopback URL in Chrome. The [launcher](../../scripts/benchmark-channels.mjs) builds into a unique temporary directory and serves that build only; Ctrl+C removes it. `--build-only` leaves an inspectable temporary build without starting a server. No product route or dependency was added.
- The [harness](../../scripts/channel-benchmark/Benchmark.svelte) uses the real editor, session, both charts and the application's [shared stylesheet entry](../../src/lib/presentation/application-styles.js), with no expanded detail. It applies the [accepted protocol](../specs/09-channel-tests.md#accepted-benchmark-setup-f-14) through changed Save actions, asserting one scoring call and matching chart totals per sample. Setup, font loading and warm-ups are excluded.
- Enter exact hardware and Chrome version. Run normally, then manually apply 4× CPU throttling in DevTools, close DevTools and repeat with the same viewport/zoom. Keep the tab visible. Throttling is declared, not automatically verified; interrupted/resized runs produce no complete report.
- Download each unreviewed JSON report: raw samples, nearest-rank percentiles, settings, fixture revision, bundle URL and environment. Scoring measures the domain call; DOM/layout timing includes editor closure; Save-to-visible uses two animation frames as a paint-opportunity estimate. It is not pixel/compositor instrumentation. CSS decoration is disabled locally.
- Verification: four [focused tests](../../test/channel-benchmark.test.js), standalone harness Svelte/TypeScript checks (zero errors/warnings) and the isolated production build passed. The stylesheet correction passed root static build/asset checks and preserved the application's generated CSS hash. Compiled JSDOM runs use reduced samples and are labelled; they are not browser performance evidence. Documentation and whitespace checks passed. The [original Chrome report](11-channel-settings-smoke.json) recorded a help-icon overlap. On 2026-12-15, help buttons were layered above popovers; the [Chrome regression report](11-channel-help-layer-smoke.json) passed all ten check groups, including adjacent-icon access, safe popover-text clicks, all 15 helps and unchanged settings behavior. Focused settings tests, `npm run check` (zero errors/warnings) and the root static build passed. Physical-device touch and user visual review are closed by the waiver above.
- On 2026-12-15, the [responsive Chrome report](11-channel-responsive-smoke.json) passed 379 DOM/interaction checks at widths 320, 360, 390, 768, 1024 and 1440 px, including 90 help-popover measurements. Settings controls, help wrapping/clipping, Save/cancel and open/closed chart details fit without horizontal overflow; saved profile/result identities remain stable for draft/help/resize actions. No source changes were needed. These are desktop viewport-emulation checks, not physical touch or painted-appearance acceptance.
- On 2026-12-15, the [native clipboard report](11-channel-clipboard-smoke.json) passed eight Chrome/CDP check groups using the unmodified Clipboard API: mouse/Enter/Space copying, saved-versus-draft text, all 26 fields including inactive values, both house systems, denied-write feedback, unchanged clipboard on failure and recovery. Original clipboard data was never read; synthetic text was written before any read, and origin permissions were reset before closing. No source changes were needed.
- On 2026-12-16, the [initial touch report](11-channel-touch-smoke.json) exposed first-tap help failures at 390×844 and 768×1024: `pointerup` cleared the guard before compatibility focus/click. The approved fix retains the guard until `mouseup` or cancellation. The [regression report](11-channel-touch-regression.json) passed 34 touch groups (all 30 first/second-tap cases, switching, disabled help and canceled input) and 11 keyboard/mouse groups, including release outside. The focused test failed before and passed after the fix; `npm run check` reported zero errors/warnings; adapter-auto, root and subpath static builds passed, including 23-asset/license verification per static path. Physical-device touch and user visual review are closed by the waiver above.
- The computer-use host was unavailable. The user separately approved a visible, isolated Chrome instance controlled directly through Chrome DevTools Protocol. An initial run was discarded when its tab became hidden; the successful runs used one foreground tab. The temporary Chrome instance and its harness server were closed afterward.

#### TC-L07 measurements (2026-12-16)

- Environment: `Mac16,13`, Apple M4, 16 GiB RAM; Chrome `159.0.8154.60`, 1440×900 viewport, device scale 1. These reports supersede the 2026-12-14 measurements, which omitted shared pattern styles. Both modes used the corrected bundle and accepted fixtures/profiles. Each mode completed nine cases with 10 warm-ups and 100 measured saves per case: 1,800 measured saves overall. Chrome confirmed the shared panel/help tokens were loaded.
- [Normal report](11-channel-benchmark-results/normal.json): worst per-case p95 scoring **3.8 ms**, DOM/layout commit **15.8 ms**, Save-to-paint-opportunity estimate **35.1 ms**.
- [4× CPU report](11-channel-benchmark-results/cpu-4x.json): worst per-case p95 scoring **10.1 ms**, DOM/layout commit **30.5 ms**, Save-to-paint-opportunity estimate **75.7 ms**. `Emulation.setCPUThrottlingRate` acknowledged rate 4; this remains a simulated slower environment, not physical weaker-device evidence.
- The full rerun passed all visible-update targets and 17 scoring targets; `sparse-solar / maximum` at 4× CPU missed scoring at p95 10.1 ms. The approved fix replaces whole-event JSON deduplication with a compact, collision-safe identity containing the same independent facts. All 525 captured complete outputs matched byte for byte; focused scorer, 507-configuration compatibility and explanation tests, static checks, root static build/assets and whitespace checks passed. The [focused follow-up](11-channel-benchmark-results/event-key-cpu-4x.json) used 10 warm-ups and 100 measured saves for that case only: p95 scoring **8.3 ms**, DOM/layout commit **27.4 ms**, visible-update estimate **65.3 ms**; both targets pass. Other cases were not rerun after this optimization. Counts, settings, raw samples, percentiles and target flags were independently checked. Existing paint-estimate, charts-only, CPU-simulation and manual-review limitations remain.

## Focused test ownership

- Arithmetic and compatibility: `test/calculate-channels.test.js`, `score-channels.test.js`, `channel-selected-compatibility.test.js` and `channel-migration-baseline.test.js`; retired cache-only suites are replaced by selected behavior and frozen evidence.
- Shared observation invariants: `test/find-boundary-memberships.test.js`, `find-receptions.test.js`, `calculate-personality-core.test.js`.
- Gateway and natal contracts: `test/calculation-boundaries.test.js`, `chart-options.test.js`, `share-url.test.js` and relevant provider tests when touched.
- Presentation and lifecycle: `test/chart-session.test.js`, `calculation-error.test.js`, `channel-selected-explanations.test.js`, `channel-chart-explanations.test.js`, `result-settings.test.js`, `render.test.js` and `app-svelte.test.js`, including focused call-count and failure assertions.

## Completion criteria

Implementation and the agreed manual-review waivers are complete. The corrected full TC-L07 run and focused follow-up resolve the timing exception as recorded above. Documented compatibility differences remain accounted for. No commit, push or deployment is implied.
