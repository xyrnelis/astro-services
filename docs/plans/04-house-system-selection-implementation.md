# Feature-04: Architecture Changes and Implementation Plan

**Feature Branch**: `04_house-system-selection`
**Status**: Original implementation, revised cosmogram convention and timed-angle requirements implemented. Manual browser checks remain.
**Behavior owner**: [Feature-04 specification](../specs/04-house-system-selection.md).

## Scope and evidence

This plan maps Feature-04 requirements to the inspected source. Business rules and open decisions belong to the specification; this document owns the proposed technical changes and implementation sequence.

- The original implementation details below predate the Svelte migration. The [timed-angle investigation](04-timed-angle-contract.md) records binding evidence and the implemented contract against the current architecture.
- [Current architecture](../../ARCHITECTURE.md) remains a description of implemented behavior. Update it only after the corresponding implementation is verified.
- Follow [code style](../../CODE_STYLE.md): native ES modules, local helpers, existing dependency boundaries and focused tests.
- No framework, server, dependency, build-system replacement or generic house-system plugin framework is needed.

## Constraints identified during planning

- [Chart calculator](../../src/lib/calculation/astronomy/chart-calculator.js): selects between Placidus and solar whole-sign cusps; the browser adapter requests Placidus houses only for that system.
- [Time resolver](../../src/lib/calculation/astronomy/time.js): `resolveBirthInstant()` requires a date and time and resolves timezone or manual-offset input. It must not silently acquire an assumed-time default.
- [App coordinator](../../src/ui/app.js): submission requires a selected city, Enter-key submission requires a time, and manual/URL calculations share the same pipeline and completed-result cache.
- [Renderer](../../src/lib/presentation/render.js): `formatBirthDetails()` accesses `birth.time.length` and formats coordinates unconditionally; unknown time or absent location would currently fail.
- [Shared URLs](../../src/lib/presentation/share-url.js): required parameters are global rather than mode-specific; detection and clearing also depend on that parameter list.
- [Boundary detector](../../src/lib/calculation/domain/find-boundary-memberships.js) accepts positions and numbered cusps. [Combined scoring](../../src/lib/calculation/domain/calculate-combined.js) calls it again on each virtual reception exchange using the supplied cusp array.

## Planned data flow

```text
Form input or shared URL
  -> validate chart mode and house-system combination
  -> resolve supplied birth instant or approved cosmogram convention
  -> ephemeris planetary positions + Placidus cusps only when requested
  -> chart calculator assigns houses and returns the selected house frame
  -> boundary memberships + receptions + cached score variants
  -> results labeled with mode, system and applicable time convention
```

The UI coordinates these steps. Astronomy owns astronomical positions and house geometry. Domain scoring consumes assigned positions and boundaries; it does not resolve time or consult DOM controls.

## Planned contracts

### Chart options and entered birth data

- Proposed stable identifiers: `chartMode` is `timed` or `cosmogram`; `houseSystem` is `placidus` or `whole-sign-sun`.
- Add `src/lib/calculation/domain/chart-options.js` as the shared owner of supported identifiers, default resolution and valid combinations. Its real consumers are form coordination, shared-input parsing and chart calculation.
- Resolve omitted legacy options to timed Placidus. For explicit cosmogram mode with no system supplied, resolve its only permitted system. Reject unsupported identifiers and explicitly incompatible combinations.
- Keep display labels in presentation code, separate from serialized identifiers. Retain the existing application language.
- Preserve entered date and applicable city/offset data. Represent unknown birth time as `time: null` in normalized input; ignore stale time-field contents in cosmogram mode.
- The option validator does not invent dates, positions, location, timezones or a cosmogram reference instant.
- Cosmogram birthplace is optional. Its reference-instant rules are owned by [Feature-04 BR-07](../specs/04-house-system-selection.md#business-rules). Do not loosen timed-mode location requirements as a side effect.

### Resolved calculation context

- Keep entered birth data separate from derived calculation time. A reference instant must not overwrite the entered unknown time or appear in a shared URL as the birth time.
- Preserve `resolveBirthInstant()` for timed input, including its error codes, historical offset resolution and minute precision.
- `resolveCosmogramInstant()` now delegates the approved reference convention to the existing timezone resolver; reference metadata is documented in the [gateway contract](../models/CALCULATION-GATEWAY.md#request-and-result).
- An interval convention would require multiple ephemeris evaluations and a defined result/uncertainty representation. That extension must be specified before committing to a single-instant resolver contract.
- Keep the existing injectable-service approach in `initializeApp()` for deterministic calculation tests.

### Chart output and house frame

- Preserve `chart.positions`, per-object position fields and `chart.cusps`; add the effective `chart.houseSystem`.
- `chart.cusps` remains 12 normalized numeric longitudes ordered by house number, starting at house 1. For the solar system these are calculated sign boundaries, not Placidus output.
- Generate the solar frame once from the original chart Sun using specification BR-02 to BR-04. Use the same frame throughout the completed calculation and every independent reception exchange.
- Keep planetary source attribution distinct from house-system labeling; solar boundaries must not be described as Swiss Ephemeris Placidus cusps.
- No score-result schema or option-key changes are required merely to select a house system; each calculation still produces the existing variants for its own assigned positions.

## Module changes

### Astronomy

- `src/lib/calculation/astronomy/chart-calculator.js`: accept validated options, default omitted options for existing callers, and branch house assignment by the effective system.
- Keep the adapter's existing `calculate(input)` entry point and extend its request with `houseSystem`. Compute planetary positions in both branches; request Swiss Placidus cusps only for Placidus.
- Apply cusp availability and substitution checks only to the Placidus branch. Solar calculation must succeed without returned Placidus cusps, while still validating all required object longitudes.
- Keep the small solar-cusp helper local to the chart calculator; reuse the canonical zodiac order and existing normalization/house-assignment helpers where applicable.
- Keep browser engine loading in its current module. Isolate adapter construction in a small factory used by the loader and deterministic engine-fake tests, so tests can assert that solar requests never call `swe.houses()`.
- `src/lib/calculation/astronomy/time.js`: add the approved cosmogram resolution path without changing timed conversion semantics; share existing date validation locally as needed.

### Domain calculations

- `src/lib/calculation/domain/chart-options.js`: add the shared option validation described above; avoid duplicating identifiers/defaults in UI and URL code.
- `src/lib/calculation/domain/calculate-channels.js` and `src/lib/calculation/domain/calculate-with-receptions.js`: no algorithm changes expected. Verify that existing rules consume solar houses correctly, including an exchange involving the Sun.
- `src/lib/calculation/domain/find-boundary-memberships.js`: use the existing sign and house boundary rules for both systems.
- `src/lib/calculation/domain/calculate-combined.js`: retain the original selected cusp array for post-exchange membership detection; never derive a new frame from a virtually exchanged Sun.
- If OD-03 chooses different policies by system, extend membership detection and combined scoring with an optional trailing context containing `houseSystem`, defaulting to Placidus for existing callers. Forward it to both natal and post-exchange detection.
- If the same membership policy is approved for both systems, retain current scoring signatures and pass the selected cusps through the existing flow. Do not introduce unused policy objects.
- Preserve event provenance, reception identity, ranking rules and the existing score-cache key grammar. Test coincident sign/house boundaries against OD-03 before exposing the new system.

### Form coordination and rendering

- `index.html`: add mode and house-system controls with explicit labels and explanatory help using existing form conventions.
- `src/ui/app.js`: centralize control-state synchronization for initial render, mode changes, clear and URL restoration; update both required state and allowed options.
- Use the same normalized request and calculation path for manual submission and shared URLs. Validate combinations before loading ephemerides.
- Update Enter-key submission and selected-city checks according to the active mode and confirmed location requirements; changing only HTML `required` is insufficient because the form uses `novalidate`.
- Retain the completed chart's mode/system and resolved convention with its result context. Render from that context rather than current editable controls, so a displayed result retains its actual calculation identity.
- On recalculation, replace memberships, reception lists and all score variants together, preserving existing result-setting reset behavior.
- `src/lib/presentation/render.js`: make birth-summary formatting mode-aware, display the selected system, and handle unknown time and any approved absent-location case explicitly. Never call string/numeric formatters on absent fields.
- `src/styles.css`: change only if the new controls or help text need layout support; reuse existing responsive and accessibility patterns.

### Shared input

- `src/lib/presentation/share-url.js`: add mode/system serialization and mode-dependent required-field validation. Keep the public reader/writer/clear functions as the entry points.
- Proposed new keys: `m` for `chartMode`, `hs` for `houseSystem`. New writers emit both explicitly; absence of both preserves legacy timed Placidus interpretation.
- Parse mode/system before determining whether time and city fields are required. Validate actual dates and applicable times through the shared resolution path before calculation.
- A cosmogram writer omits `t`; a reader returns unknown time without using a supplied stale `t` to calculate. Location fields follow OD-02.
- Include both new keys in shared-state detection and clearing. Mode/system-only partial links must be treated as incomplete input, not as an empty page.
- Remove parameters that no longer apply when replacing a previous timed URL with a cosmogram URL. Preserve unrelated parameters, path and fragment.
- Keep URLs limited to applicable entered birth data and calculation options; do not add result-setting switches, internal ephemeris output, storage or telemetry.

## Implementation sequence and gates

The steps describe the implementation sequence and its decision gates.

### Step 1: Timed astronomy and shared chart options

Status: implemented; focused tests and build passed.

- Add the option validator, system-aware adapter/chart calculation and focused tests; preserve the current UI default.
- Gate: specification solar geometry is approved. No unknown-time convention is needed for this step.
- Verify: solar sign/cusp fixtures, longitude normalization, same-instant positions across systems, missing/invalid bodies, no solar Placidus request, and existing Placidus cusp/substitution errors.
- Check: `node --test test/chart-options.test.js test/chart-calculator.test.js` and `npm run build` after those planned tests exist.

### Step 2: Boundary and reception integration

- Settle OD-03, then apply any required membership-context changes and regression coverage. Keep scoring rules unrelated to house-system compatibility intact.
- Gate: Step 1 and approved boundary semantics. Do not enable solar selection in the UI with unresolved cached-result behavior.
- Verify: selected cusps before/after exchanges, fixed frame when the Sun is exchanged, coincident sign/house triggers, and baseline/reception/boundary/combined results and ranking compatibility.
- Check: the existing `find-boundary-memberships`, `find-receptions`, `calculate-channels`, `calculate-with-boundaries`, `calculate-with-receptions` and `calculate-combined` test files using `node --test` with explicit paths.

### Step 3: Complete timed-system selection

- Connect the selector, result-system label and timed shared-URL mode/system support, including clear and legacy links.
- Gate: Steps 1-2. The cosmogram control remains unavailable until its calculation contract is approved and implemented.
- Verify: defaults, switching/recalculation, complete cache replacement, result labels, two timed-system URL round trips, legacy URLs, invalid values and parameter clearing.
- Check: focused chart-selection app tests, `test/share-url.test.js`, `test/render.test.js`, existing `test/app-reception-controls.test.js`, and `npm run build`.

### Step 4: Cosmogram resolution

- Resolve OD-01/OD-02 and specify resulting fixtures, then implement normalized unknown-time input and the approved calculation-context resolver.
- Gate: reference-instant versus interval behavior and its data contract are confirmed. Existing known-time conversion remains covered separately.
- Verify: missing time accepted only for cosmograms, stale entered time ignored, applicable location/offset rules, date validation, convention disclosure data and intraday sign-transition expectations.
- Check: focused resolver tests and `test/time.test.js`, including the existing whole-hour regression.

### Step 5: Complete cosmogram UI and sharing

- Resolve OD-04, enable mode transitions, connect the resolver, extend URL validation/writing, and render unknown-time summaries and approved help text.
- Gate: Steps 2-4 and all specification open decisions resolved.
- Verify: cosmogram success without time, Placidus rejection at input boundaries, prior time ignored, return-to-timed behavior, clear, restored form state, convention labeling and URL reproduction.
- Check: focused app, URL and renderer tests plus `npm run build`; manually check keyboard submission and narrow-screen layout for both modes.

### Step 6: Verified documentation and handoff

- After the implementation checks pass, update the current architecture with the verified flow and new module responsibility. Record implemented status in the owning specification.
- Update existing model owners only if an implemented shared contract actually changes; link rather than copy definitions into a parallel model document.
- Run `git diff --check` for each implementation change. Run the focused checks affected by the final integration; repeat broader checks only when changes or failures justify them.
- Retain GitHub Pages module paths and build output structure. No publishing or deployment change is part of this feature.

## Planning outcome

Confirmed decisions are recorded in the feature specification.
