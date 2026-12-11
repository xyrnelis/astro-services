# Feature-05: Personality Core Implementation Plan

**Feature Branch**: `05_personality-core-calculation`
**Status**: Implemented; automated verification complete. Manual browser verification remains.
**Behavior owner**: [Personality Core specification](../specs/05-personality-core-calculation.md).

## Scope and references

Implement the confirmed core rules, independent supplemental counts and the three core-specific settings in the existing positions panel. The specification owns all calculation rules and the major-ruler mapping; this document owns the technical sequence and proposed contracts.

- [Code style](../../CODE_STYLE.md): local helpers, pure domain logic, existing ES modules and focused tests.
- [Current architecture](../../ARCHITECTURE.md): verified responsibilities; update only after implementation is verified.
- [Relationship model](../models/PLANET-RELATIONS.md): canonical planets, dual rulers and display order.
- [Boundary requirements](../specs/03-boundary-planet-channel-scoring.md) and [reception contract](../models/RECEPTION-CONTRACT.md): existing memberships, pair/configuration identities and independent exchanges.

No new dependency, framework, server, birth input, share-URL field or channel-scoring option is required. This plan does not authorize implementation.

## Integration points inspected before implementation

- [App coordinator](../../src/ui/app.js) builds the chart, detects boundary memberships and reception lists, calculates channel variants and renders the positions panel in the shared manual/URL calculation path.
- The completed-result cache now retains `houseSystem` and the core variants alongside the existing positions, cusps, reception lists and channel results. Core evaluation receives the selected house system explicitly.
- [Positions renderer](../../src/lib/presentation/render.js) produces the placements table and existing lists through `renderPositions()`. The core section belongs directly after the planet placements table, before boundary and reception lists.
- [Boundary detector](../../src/lib/calculation/domain/find-boundary-memberships.js) already returns additional sign/house facts with trigger identities and distances. Reuse it for natal and post-exchange membership detection.
- [Reception detector](../../src/lib/calculation/domain/find-receptions.js) returns original pairs and distinct boundary-derived reception configurations. Reuse these results; major-only core mode must not change reception eligibility.
- [Combined scoring](../../src/lib/calculation/domain/calculate-combined.js) already keeps each exchange independent and reuses the supplied cusp frame. Its channel contribution events are not Personality Core events.

## Implemented flow

```text
Existing successful chart calculation
  -> original positions, cusps, house system
  -> existing boundary and reception detection
  -> Personality Core variants for its three settings
  -> positions/receptions panel + core controls and selected summary

Core checkbox change
  -> select matching core variant
  -> update only the core summary; retain controls and keyboard focus
```

Keep the original chart and channel caches unchanged. Switching a core setting performs no astronomy request and changes no channel result setting.

## Domain design

### Module and input

- Add `src/lib/calculation/domain/calculate-personality-core.js` as a pure domain module imported by the app.
- Proposed entry point: `calculatePersonalityCore(chart, { memberships, receptions, boundaryReceptions })`.
- The required chart context contains all original object positions, 12 ordered cusps and the selected `houseSystem`.
- Validate the data needed by core evaluation: complete known planets, recognized signs/houses, valid longitudes, supported system and finite cusps. Do not infer a house system from coincidental cusp spacing.
- Keep the sign-specific major-ruler map local to this module while it has only this consumer. Implement the mapping from the specification; do not derive it from the first planet of a channel.
- Import dual rulers from `rulersBySign`, planet IDs/display order from the catalog, and zodiac order from the existing zodiac module. Do not alter shared reception rulership.
- Keep occurrence building, identity comparison, summary aggregation and small placement helpers local unless another runtime consumer genuinely needs them.

### Original occurrences

- Build a reason ledger before aggregating counts; use stable rule IDs for explicit Sun, Sun conjunction, Sun-sign ruler, ruler conjunction, first-house ruler and first-house occupancy.
- Each reason retains recipient planet and anchor when applicable. A ruler occurrence identifies the selected ruler; a ruler-conjunction reason identifies its ruler anchor.
- Use the effective sign of the original Sun, per-anchor full-sign equality and the current rulership mode. Exclude each anchor from its own conjunction group.
- For Placidus, derive the first-house ruler from the unrounded longitude at cusp 1, then include original house-1 occupants. For solar whole-sign charts, omit both first-house groups.
- Different rule IDs preserve independently qualifying reasons even when their recipient and anchor are the same, as in specification TC-08.

### Supplemental occurrences

- Build virtual configurations from the existing memberships and reception instances, following the specification's boundary placement and independent exchange rules. Preserve original input objects.
- Boundary placements change eligible sign/house facts, not physical longitudes or the original cusp frame. Combine sign and eligible house changes according to the boundary specification; do not substitute a Cartesian product of arbitrary planet movements.
- For each original reception, exchange the two original position objects independently. For boundary-derived instances, retain their existing configuration/trigger identity and apply the owning placement/exchange rules rather than inventing a second detector.
- Evaluate core reasons on each virtual configuration. Re-evaluate Sun-sign rulers using its effective sign; never regenerate solar cusps from a virtually moved Sun.
- Compare reason identities with the original ledger. Keep only newly eligible reasons; do not copy unchanged original reasons or subtract ones lost virtually.
- Retain a separate configuration identity in provenance so distinct boundary triggers and reception instances remain countable even when they select the same recipient/reason.
- With both supplement options on, include natal boundary additions, reception additions and post-exchange boundary additions. Compare a post-exchange boundary ledger against both original reasons and those already present in that reception's pre-boundary ledger.
- Deduplicate repeated traversal within a configuration, without deduplicating distinct independently eligible configurations. Preserve processing-order independence.
- Use existing eligibility helpers; do not reuse channel award totals or channel-specific suboption gating as core counts.

### Output and variants

Implemented keys use the bit order dual rulership, boundaries, receptions (`000` through `111`). Variant fields are `original`, `supplemental`, `summary` and `supplementalSummary`.

- Proposed result: a core-specific `variants` collection for the eight combinations of dual rulership, boundaries and receptions. Give these keys an explicitly documented bit order local to this module; do not reuse channel `OptionKey` values.
- Each variant contains original occurrences, supplemental occurrences, original planet summaries and supplemental planet summaries. Occurrences use IDs and numeric counts, without localized labels or HTML.
- Supplemental provenance retains phase, trigger/configuration identity and reception identity where applicable. Aggregation keeps original and additional counts separate.
- Supplemental events also retain explanation snapshots of recipient/anchor signs, Sun sign, qualifying reception signs and eligibility/post-exchange transitions. These fields do not participate in occurrence identity or counting; the renderer uses symbols and distinguishes the two boundary stages.
- Prepare original ledgers once per rulership mode and reuse intermediate configurations where practical. Eight UI combinations do not require eight astronomy or channel calculations.
- Sort original and supplemental summaries independently as specified. A planet may occur in both lists with different counts.

## UI design

- Extend `renderPositions()` with an optional core-data argument after its existing arguments, preserving current callers and output when that argument is absent.
- Render the heading, one row of the three checkboxes and a separately replaceable summary container. Use the exact labels and initial unchecked states from the specification.
- Add a focused `renderPersonalityCoreSummary()` export in `src/lib/presentation/render.js`, used by initial rendering and checkbox updates; formatting must consume prepared counts rather than calculate eligibility.
- Render original entries with `(xN)`, followed on the next line by supplemental entries inside literal braces only when the selected variant has additions. Expose supplemental provenance without changing original counts or sort order.
- In `src/ui/app.js`, add the injectable core calculator alongside existing domain services. Compute/cache its variants using the completed chart and already-detected memberships/receptions.
- Delegate core checkbox events from the stable positions container because the section is generated after each chart. Read only core-specific controls and replace only the summary so focus is preserved.
- Keep core state/cache distinct from channel state/cache. Clearing, failed calculation and successful replacement must not leave a previous chart's summary accessible.
- Apply the specified initial settings when rendering a new chart, including shared-input restoration; retain the existing birth-data-only share contract.
- In `src/styles.css`, use scoped flex layout, equal checkbox alignment and wrapping at narrow widths. Avoid global control changes that alter the existing birth form or result settings.
- Group explanation rows by recipient in display order, inside a keyboard-focusable 280px scroll region with a mobile viewport-based height. Style count text through its own 14px span so symbols retain their existing sizes.
- No static core controls need to be added to `index.html`: the section is owned by the existing dynamic positions panel.

## Implementation sequence

### Step 1: Original core and rulership modes

- Implement the pure original ledger, major-only mapping, dual-ruler selection, first-house handling and stable sorted summaries.
- Verify specification TC-01 to TC-08 using `test/calculate-personality-core.test.js`, including the exact solar chart counts and a Placidus cusp-sign fixture.
- Add coverage proving Cancer uses Moon in major-only mode, and that Scorpio/Aquarius/Pisces use the confirmed sign-specific major rulers rather than channel-first planets.
- Verify input immutability and independent rule/anchor counting. Do not expose incomplete supplemental controls in the UI.

### Step 2: Boundary supplements

- Consume existing memberships, build permitted virtual placements and add newly qualifying core reasons with trigger provenance.
- Verify TC-11 plus sign/house overlap, Sun crossing a sign boundary and changing its ruler, exact thresholds inherited from the detector, and unchanged original-reason suppression.
- Assert fixed cusp frame, solar first-house omission and no duplicate reason within a configuration.

### Step 3: Reception and combined supplements

- Consume original pairs and boundary-derived instances; implement independent swaps and post-exchange boundary evaluation with the planned ledger comparisons.
- Verify TC-09 and TC-12, including the exact Sun/Mars example, already-original recipients gaining new reasons, overlapping pairs and a stationary boundary partner creating a new conjunction.
- Reverse pair/configuration processing order and compare occurrence multisets and summaries. Test that repeated enumeration cannot inflate counts and that separate valid instances remain independent.
- Check all eight variants. Reception eligibility must stay unchanged when core dual rulership is off.

### Step 4: Positions-panel controls and lifecycle

- Integrate the core calculator/cache, render the default main result, then connect the three independent controls and supplemental summary.
- Extend `test/render.test.js` for exact suffixes, braces, empty supplements, ordering, accessible labels and preserved existing sections.
- Add `test/app-personality-core.test.js` for initial defaults, all settings, channel/core independence, focus retention, no astronomy on toggles, recalculation, failure, clear and shared restoration.
- Exercise Placidus, solar timed charts and a no-city cosmogram. Compare original channel results before and after core toggles.

### Step 5: Verification and documentation handoff

- Run focused Node tests for the new calculator/app integration and existing renderer, boundary detector, reception detector and channel scorers that the implementation touches.
- Run `npm run build` and `git diff --check`. Do not introduce tooling or dependency changes for this feature.
- Manually check the three-control row, wrapping, keyboard operation and summary placement in the positions panel.
- Once verified, update the specification status and current architecture with actual modules/flow. If a shared contract changes, update its existing model owner rather than copying it into this plan.
- Keep feature requirements in `docs/specs/` and implementation plans in `docs/plans/`; preserve relative links when documents move.

## Verification record

- Original, boundary, reception and combined behavior is covered by `test/calculate-personality-core.test.js`.
- Real rendering, defaults, all eight settings, focus, channel independence, failure, clear and shared restoration are covered by `test/app-personality-core.test.js`.
- Manual browser layout and keyboard verification remain outstanding.

## Completion conditions

- Every successful chart displays the original ranked core with the approved default settings.
- Supplemental reasons match the specification and remain separate, attributable and independently countable.
- Existing channel calculations, reception detection, chart inputs and shared URLs retain their behavior.
- Report executed checks and any remaining manual verification. No commit, push or deployment is authorized by this plan alone.
