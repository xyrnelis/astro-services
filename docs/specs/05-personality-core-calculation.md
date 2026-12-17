# Feature-05: Personality Core Calculation

**Feature Branch**: `05_personality-core-calculation`
**Created**: 2026-11-30
**Status**: Implemented; automated verification complete. Manual browser verification remains.

## Purpose and references

Identify the planets that most strongly reflect and influence personality under the rules below. Count each planet's occurrences in the core and display the ranked result automatically in the panel containing planet placements and receptions for every successfully calculated chart.

- **[R1]** [Baseline channel calculation](../specs/00-channel-calculation.md): existing full-sign conjunction definition.
- **[R2]** [Planet relationships](../models/PLANET-RELATIONS.md): canonical planet IDs, display order and sign-rulership projections.
- **[R3]** [Reception detection](../specs/01-reception-detection.md) and [reception scoring](../specs/02-reception-channel-impact.md): eligible pairs and independent virtual exchanges.
- **[R4]** [Boundary scoring](../specs/03-boundary-planet-channel-scoring.md): additional sign/house memberships and their interaction with receptions.
- **[R5]** [House systems and cosmograms](04-house-system-selection.md): selected house frame and unknown-time convention.
- **[R6]** [Current architecture](../../ARCHITECTURE.md): astronomy, domain and UI responsibilities.
- **[R7]** [Positions panel renderer](../../src/lib/presentation/render.js): existing placements, boundary and reception sections.

- [Implementation plan](../plans/05-personality-core-calculation-implementation.md): proposed modules, contracts and verification sequence.

## Behavior before this feature

- Each successful chart contains positions for all 12 configured objects, the selected house system and 12 numbered cusps.
- The positions panel displays placements, boundary memberships, original receptions and boundary-derived receptions.
- Channel calculations and result-setting controls already use the same chart data.
- No Personality Core calculation or ranked core section currently exists.

## Use Case & Testing *(mandatory)*

### UC-01: Inspect the original personality core

**Actors:** User; Astro Services.
**Preconditions:** A valid chart is successfully calculated in either house system or cosmogram mode.

**Main Success Scenario:**
1. System uses the original positions to evaluate the core rules in BR-01 to BR-08.
2. System records each qualifying occurrence and aggregates counts by planet ID.
3. System displays a `Ядро личности` section in the existing positions/receptions panel.
4. User sees each qualifying planet once, with its occurrence count in the form `×N`.
5. Entries are ordered by descending original-core count.

**Alternative Flows:**
- **Alt-01:** A planet qualifies through several independent reasons; its count reflects all permitted occurrences.
- **Alt-02:** Several planets have equal counts; deterministic ordering follows FR-03.
- **Alt-03:** Solar whole-sign houses duplicate the Sun's sign grouping; the entire first-house rule is skipped under BR-07.
- **Alt-04:** A cosmogram uses the same core rules on its computed reference chart and retains the existing approximate-position explanation from [R5].

**Exception Flows:**
- **Ex-01:** A failed chart calculation must not produce a core calculated from incomplete or previous chart data.

**Acceptance Scenarios:**
- **AS-01:** Given any valid chart, when results appear, the core section is visible without enabling a result-setting switch.
- **AS-02:** Given a chart with no Sun conjunction, when the original core is evaluated, the explicit Sun rule still contributes one occurrence.
- **AS-03:** Given one planet qualifying for several permitted reasons, when displayed, one entry shows their aggregated count.
- **AS-04:** Given a solar whole-sign chart, when evaluating first-house occupants, no occurrence duplicates the Sun-conjunction group merely because it is also house 1.
- **AS-05:** Given counts 3, 1 and 2, when rendered, entries appear in the order 3, 2, 1 with `×3`, `×2` and `×1` respectively.

### UC-02: Inspect boundary and reception additions

**Actors:** User; Astro Services.
**Preconditions:** Original core calculation is available; one or more boundary/reception configurations may add eligible planets.

**Main Success Scenario:**
1. System retains the original core and its counts.
2. User enables the core section's boundary and/or reception checkbox; system evaluates the corresponding supplemental configurations under BR-11 to BR-14.
3. System shows supplementary glyph-and-counter entries on a separate line labeled `Дополнительно:` after the main calculation, distinguishing them from the original core.

**Alternative Flows:**
- **Alt-01:** No supplemental planet qualifies; the original core remains visible.
- **Alt-02:** A supplemental planet already appears in the original core; its additional occurrences appear on the labeled supplemental line without changing the original count.
- **Alt-03:** Several reception pairs overlap; each exchange-based extension starts each pair from original positions, following [R3].

**Exception Flows:**
- **Ex-01:** Supplementary processing must not mutate original positions, house boundaries, original-core counts or channel results.

**Acceptance Scenarios:**
- **AS-06:** Given boundary/reception additions, when displayed, the labeled supplemental line follows the main list and the original counts remain identifiable.
- **AS-07:** Given independent reception pairs, when their processing order changes, supplemental output remains deterministic under BR-11 to BR-14.
- **AS-08:** Given the original and supplemental views, when channel result switches change, the always-visible original core is not removed or recalculated from a virtual chart.

### UC-03: Recalculate, restore and clear

**Actors:** User; Astro Services.
**Preconditions:** User has entered birth data or opened a shared chart URL.

**Main Success Scenario:**
1. Manual submission or shared-URL restoration calculates the core from the resulting chart.
2. A successful recalculation replaces the original and supplemental core data together with the positions panel.
3. Clearing the form removes the core with the other chart results.

**Acceptance Scenarios:**
- **AS-09:** Given equivalent manual and shared input, when calculated, core counts and ordering agree.
- **AS-10:** Given a new calculation with another house system, when rendered, first-house elements use the new selected frame.
- **AS-11:** Given a displayed core, when the form is cleared, no old core entries remain.

## Requirements *(mandatory)*

### Business Rules

- **BR-01:** The explicit Sun rule always contributes one occurrence of `Sun` to the original core. This does not cap Sun's total count if another permitted reason also selects it.
- **BR-02:** Every other planet conjunct the Sun contributes one occurrence under the Sun-conjunction rule. Here the user's `0` denotes conjunction; use [R1]'s full-sign equality, without a degree-based orb, for either house system.
- **BR-03:** Each selected ruler of the Sun's sign contributes one occurrence. With `Двойное управление` off, select the sign-specific major ruler defined below. With it on, select both distinct rulers from [R2]'s existing catalog, each once.
- **BR-04:** Every other planet conjunct the selected Sun-sign ruler contributes one occurrence under that ruler's conjunction rule, using the same full-sign definition. With multiple rulers, evaluate each anchor independently; a recipient shared by both conjunction groups receives one occurrence per anchor.
- **BR-05:** First-house elements comprise the ruler of the sign at cusp 1 and the original planets assigned to house 1. The ruler is determined from the cusp's sign, not the channel catalog's ownership of house number 1.
- **BR-06:** For Placidus, use the chart's original cusp 1 and house assignments. Each qualifying house-1 planet contributes one occurrence under the first-house occupancy reason; first-house ruler selection follows BR-03 and the same dual-rulership setting.
- **BR-07:** With Whole Sign from Sun sign, including cosmograms, skip the entire first-house rule: both its ruler and occupants. They repeat the Sun-sign rules. Other independently qualifying core reasons remain eligible.
- **BR-08:** Count occurrences, not just unique membership. Retain independent reasons; exclude an anchor from its own conjunction group, following [R1]. Within one group for one anchor, one physical planet is selected at most once. No recursive traversal of conjunctions or rulers is implied.
- **BR-09:** Original-core evaluation reads original chart positions only. Boundary placements and reception exchanges are supplementary and must not overwrite the original core or anchor it to a virtually moved Sun.
- **BR-10:** Reuse the planet universe, sign identifiers, dual rulers and ordering from [R2]. The sign-specific major-ruler mapping below applies to this feature's single-ruler mode only; it does not replace reception or channel relationships.
- **BR-11:** Supplements evaluate core eligibility in additional boundary placements and independent reception swaps, using the eligibility/placement rules from [R3]/[R4]. A planet is not added merely because it is a reception partner of a core planet. Channel award totals are not core occurrence counts.
- **BR-12:** Re-evaluate the Sun-sign ruler anchors for the effective Sun sign in each virtual configuration, under the current dual-rulership setting. Preserve the original physical house frame, including during Sun exchanges; solar charts still skip the entire first-house rule.
- **BR-13:** Count only newly qualifying reasons: identify an occurrence by selecting rule, recipient and anchor where applicable. A reason already present in the original core is not repeated merely because a configuration is evaluated. Positions or signs changing without a newly qualifying reason do not create another occurrence. Retain original occurrences even if virtual eligibility disappears.
- **BR-14:** Keep distinct eligible boundary triggers and independent reception instances separately attributable. Count each new reason once per generating configuration; repeated traversal of that configuration cannot duplicate it. When both supplement options are on, include boundary-only, reception-only and combined effects following [R4]'s independent placement/exchange phases. Combined effects must add newly eligible reasons beyond those already counted for that reception before its boundary extension.

### Sign-specific major rulers

This mapping is confirmed for Personality Core with `Двойное управление` unchecked. It is distinct from choosing the first planet of a channel.

- Aries: Mars; Taurus: Venus.
- Gemini: Mercury; Cancer: Moon.
- Leo: Sun; Virgo: Mercury.
- Libra: Venus; Scorpio: Pluto.
- Sagittarius: Jupiter; Capricorn: Saturn.
- Aquarius: Uranus; Pisces: Neptune.

### Functional Requirements

- **FR-01:** Add `Ядро личности` as a subsection directly after the planet placements table, before boundary and reception sections in the positions panel. Show the main result by default for every successful chart, independently of channel-scoring switches.
- **FR-02:** Render one main-list entry per planet with positive count, using existing planet labels/icons and a literal suffix `×N`, for example `×1` or `×3`. Use compact horizontal glyph-and-counter groups without parentheses, braces or comma separators. Use 14px for count text in both original and supplemental lists; preserve symbol sizes. Omit zero-count planets.
- **FR-03:** Sort by descending original count; use the existing `DISPLAY_PLANETS` order to break ties.
- **FR-04:** Place optional supplemental output on a separate line labeled `Дополнительно:` after the main list. Preserve its origin as boundary, reception or combined, without merging it into an unexplained main count. Each supplemental planet uses its own additional `×N` count, including planets already in the main list. Sort this list by descending additional count, with the same tie-breaker. Do not fold additional counts into main-list ordering.
- **FR-05:** Keep occurrence provenance available for verification: recipient planet, selecting rule, anchor when applicable, and supplemental trigger/reception identity when applicable. Do not infer counts from formatted strings.
- **FR-06:** Manual calculation, shared restoration, recalculation and clear must update the core consistently with the positions panel. Shared links continue to serialize chart input, not calculated core entries.
- **FR-07:** Preserve the existing positions table, reception lists, channel matrices, score options and rankings. Core occurrence counts do not add channel awards.
- **FR-08:** Directly under `Ядро личности`, place three independently operable checkboxes in one row: `Двойное управление`, `Учитывать пограничности`, `Учитывать рецепции`. All start unchecked. The first changes ruler selection for original and supplemental calculations; the other two select supplemental phases. These are core-specific settings, independent of channel result switches.
- **FR-09:** With both supplement options off, show only the main list. With either on, show the matching additions on the labeled supplemental line; omit an empty supplemental list. A changed setting updates core results for the current chart without recalculating astronomy.
- **FR-10:** Support wrapping on narrow screens and accessible planet names. Keep documentation in English and the existing product interface in Russian.
- **FR-11:** Supplemental explanations put the counted planet first, then show planet/sign symbols for the effective conjunction, `(дисп. ☉ <sign>)` for the Sun-sign ruler, the qualifying reception signs after `рецепция:`, and eligibility boundary transitions after `погр.:`. If a later post-exchange boundary also contributes, distinguish it with `после обмена:`. House reasons show the relevant house symbols. Distinct qualifying configurations remain distinguishable without changing counts.
- **FR-12:** Group supplemental explanations by recipient planet in `DISPLAY_PLANETS` order, starting with Sun through Pluto, followed by Chiron and Proserpina. Separate groups with light spacing and dividers. The expanded explanation area is 280px tall on desktop, adapts to mobile viewport height and scrolls internally; it remains keyboard scrollable.

### Key Entities

- **CoreOccurrence:** A planet selected once by a specific core rule; retains its anchor and origin for counting and verification.
- **CorePlanetSummary:** Planet ID and positive original count, derived from original occurrences; sorted for presentation.
- **CoreSupplement:** Additional occurrences grouped by planet, with origin, trigger and reception identity where applicable; shown on the labeled supplemental line after the original summary.

### Scope and affected boundaries

- Domain responsibility: a pure core calculator consuming original chart positions, selected house frame and canonical rulership relationships.
- UI responsibility: calculate alongside the existing chart-derived lists and render in the same panel for manual and restored charts.
- Supplemental evaluation may consume existing memberships and reception instances; it must not duplicate their eligibility algorithms.
- The implementation follows the approved specification; its module boundaries and verification are recorded in the linked implementation plan.
- New chart inputs, new house systems, channel-score changes, interpretive personality descriptions and recursive dispositorship chains are outside scope.

## Verification fixtures

- **TC-01:** Sun in Leo with Mercury elsewhere: the explicit Sun rule contributes exactly one `Sun` occurrence. Other rules, if applicable, are evaluated separately.
- **TC-02:** Sun 1° Aries, Mercury 29° Aries and Venus 0° Taurus: the Sun-conjunction group includes Mercury and excludes Venus and Sun, regardless of the degree separation.
- **TC-03:** A selected Sun-sign ruler shares its sign with two other planets: each other planet contributes one occurrence for that anchor; the ruler does not select itself as its own conjunction.
- **TC-04:** A planet appears in the Sun-conjunction group and a permitted first-house group in Placidus: retain both independent occurrences.
- **TC-05:** In a solar whole-sign chart, house 1 contains Sun and Mercury: Sun's explicit occurrence and Mercury's Sun conjunction remain, with no repeated first-house occupant contribution.
- **TC-06:** For Placidus, cusp 1 is exactly 0° Taurus: its ruler is selected from Taurus under the approved rulership policy. A planet assigned to house 1 is eligible regardless of whether its sign matches cusp 1.
- **TC-07:** Given original summary counts Mercury 3, Sun 2 and Mars 2, render Mercury first, then Sun and Mars in display order, with the exact count suffixes. This fixture tests presentation, not a complete chart.
- **TC-08:** Solar chart: Sun 130°, Mercury 131°, Moon 100°, Venus 45°, Chiron 190°, Mars 10°, Pluto 220°, Jupiter 250°, Neptune 340°, Saturn 280°, Uranus 310°, Proserpina 160°. Major-only output is Sun `×2`, Mercury `×2`: explicit Sun, Sun as Leo ruler, Mercury conjunct Sun, Mercury conjunct Leo's ruler. Dual mode adds Moon `×1` as the second Leo ruler; no other object shares Moon's sign. No first-house reasons are added.
- **TC-09:** With major-only solar houses, evaluate the isolated Sun/Mars reception: Sun 10° Aries, Mars 10° Leo, Mercury 15° Leo; all other objects occupy other signs. The original core contains Sun, Mars and Mercury once each. Exchange Sun/Mars: new Sun-ruler, Mercury-conjunct-Sun and Mercury-conjunct-ruler-Sun reasons add Sun `×1` and Mercury `×2` on the supplemental line. Unchanged original reasons are not copied, and original counts remain.
- **TC-10:** Verify both timed house systems and a cosmogram, manual/shared equivalence, repeated calculation, clear and stable original results while result-setting switches change.
- **TC-11:** Sun 29° Aries and Mercury 5° Taurus: a Sun-to-Taurus boundary configuration adds Mercury's Sun-conjunction reason and changes ruler selection to Venus in major-only mode. Other independently qualifying reasons are evaluated separately; the physical house frame remains fixed.
- **TC-12:** Verify boundary-only, reception-only and combined fixtures, overlapping pairs, duplicate suppression per configuration and an already-original planet gaining a different supplemental reason. All three settings initially remain off.

## Confirmed decisions

- Both rulership modes are available; the major-only mapping above is the default.
- Solar charts skip the complete first-house rule; Placidus uses the zodiac sign at cusp 1 for its ruler.
- Supplements evaluate virtual placements and exchanges, update ruler anchors, and count only additional qualifying reasons. Combined boundary/reception effects are included when both options are on.
- All three core-specific checkboxes start unchecked. Specification work does not authorize runtime implementation.

## Planned channel independence

[Feature-09](09-channel-calculation.md) changes channel scoring only. Preserve Core rules, fixed detection inputs and the presentation above. Proposed observation extraction is in [shared placements](09-chart-observations.md).
