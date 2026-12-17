# Feature-09: Natal Observations and Shared Placements (part 3)

Status: planned extraction of existing observation rules for Feature-09; current detection behavior is preserved.

## Purpose and references

Preserve original positions, informational boundaries, and natal reception lists as chart-derived facts. Personality Core continues to use these inputs and its own scoring rules.

- [Planet relationships](../models/PLANET-RELATIONS.md).
- [Reception contract](../models/RECEPTION-CONTRACT.md): pair identity and ordered configurations.

## Shared placement rules

- **OBS-01:** Natal informational and Personality Core boundary detection retain symmetric ±3° sign and ±1.5° house orbs. These are fixed observation parameters, separate from the channel profile. Use exact circular distance as defined in [base calculation](09-channel-calculation.md).
- **OBS-02:** The natal sign and house remain authoritative. Motion, retrogradation and speed do not affect boundary eligibility. An exact cusp N belongs to house N; immediately before it is house N−1, immediately after it is N, including 12/1 wrap.
- **OBS-03:** For fixed natal observations and Personality Core, preserve the current cusp-based algorithm: for each qualifying cusp N, if the natal house is N, add N−1; if it is N−1, add N. Otherwise use the normalized forward offset `(longitude − cuspLongitude + 360) % 360`: below 180° add N−1, otherwise add N. Preserve cyclic numbering and all distinct additional houses. Memberships follow `DISPLAY_PLANETS` order, sign first and then cusps in house order. Sign boundary membership uses the adjacent sign, including Pisces/Aries wrap. At exact 0° of a sign the preceding sign is secondary. Channel-specific expanded membership is owned by BR-12 in [boundary scoring](09-channel-boundaries.md).
- **OBS-04:** For fixed observation/Core placements, use the combined placement when both dimensions qualify; for multiple eligible houses, use each distinct added house and count each added sign fact once. For a single dimension, change only that dimension. Channel placement enumeration is owned by BR-13/16 in [boundary scoring](09-channel-boundaries.md); channel exchanges and received-coordinate evaluation follow BR-19/25 in [reception scoring](09-channel-receptions.md). Core-specific scoring remains owned by [Personality Core](05-personality-core-calculation.md).
- **OBS-05:** Preserve `Пограничности` beneath positions and `Взаимные рецепции с пограничностью` beneath the original reception list; display both even when their lists are empty. Empty messages: `Пограничные положения не обнаружены`, `Взаимные рецепции с пограничностью не обнаружены`. Detect at chart calculation. Channel controls never alter these lists or Core.
- **OBS-06:** Core uses full-sign equality for conjunctions, with no degree-based orb; its own rule and supplemental evaluation remain in [Personality Core](05-personality-core-calculation.md). Channel conjunction extensions do not apply here.

## Reception detection rules

- **OBS-BR-01**: Evaluate all 66 unordered pairs of distinct planets from the 12 chart objects.
- **OBS-BR-02**: Consider both primary and minor sign rulers with equal authority.
- **OBS-BR-03**: A/B qualifies when B rules A's original sign and A rules B's original sign.
- **OBS-BR-04**: Exclude any pair occupying the same original sign.
- **OBS-BR-05**: Planets belonging to the same channel can qualify if their signs differ.
- **OBS-BR-06**: Each unordered pair appears once, including intersecting pairs with a shared planet.
- **OBS-BR-07**: Original detection reads natal positions only and performs no exchange, mutation or scoring.
- **OBS-BR-08**: One-sided rulership, houses, exaltation and aspects do not qualify a pair.
- **OBS-BR-09**: Use the deterministic order and IDs from the reception contract.

```text
A != B
AND sign(A) != sign(B)
AND B in rulersBySign[sign(A)]
AND A in rulersBySign[sign(B)]
```

## User interface

- Preserve the existing boundary item formats `Планета — знак Знак` and `Планета — дом N (Граница дома M)` using the existing labels and glyphs. Boundary-derived reception items show the qualifying signs and the `(пограничность: ...)` trigger list. Preserve distinct configurations and their order from the reception contract.

- **OBS-UI-01**: Add `Взаимные рецепции` in the positions panel after Personality Core and `Пограничности`.
- **OBS-UI-02**: Display one line per unique pair with each planet's original sign and house: `Венера в Овне, 7 дом ↔ Марс в Тельце, 8 дом`.
- **OBS-UI-03**: Use original signs and plain Russian inflected planet/sign names.
- **OBS-UI-04**: Keep the existing Russian interface and position table unchanged.
- **OBS-UI-05**: If the list is empty, show `Взаимные рецепции не обнаружены`.
- **OBS-UI-06**: Recalculate the list on every successful chart computation.
- **OBS-UI-07**: Clearing the form removes the list; shared-URL restore reproduces it.
- **OBS-UI-08**: Allow wrapping on narrow screens; escape user-facing text as appropriate.


## Use cases

### OBS-UC-01: Display results

Given 12 valid chart positions, when a calculation completes, render every unique
qualifying pair in the positions panel, or the empty-state message.

### OBS-UC-02: Minor rulership

Given Mars in Cancer and Sun in Scorpio, detection includes that pair because both
sign-rulership conditions are satisfied, including minor rulership.

### OBS-UC-03: Same channel and same-sign exclusion

Given Mars in Aries and Pluto in Scorpio, include the pair.
Given Mars and Pluto both in Scorpio, exclude the pair.

### OBS-UC-04: Intersecting receptions

Given Venus in Aries, Mars in Taurus and Pluto in Taurus, include Venus/Mars and
Venus/Pluto once each. Exclude Mars/Pluto because their signs are identical.

### OBS-UC-05: Refresh and restore

Given a successful recalculation, publish the new pair list. Starting a calculation clears previous chart-derived lists; terminal failure keeps them cleared under [calculation error handling](08-calculation-error-handling.md).
Given form clear, remove its results.
Given equivalent manual inputs and shared URL data, show identical pairs.

## Acceptance checks

- **OBS-AT-01**: All 66 candidate pairs are tested once per chart.
- **OBS-AT-02**: Venus in Aries and Mars in Taurus qualifies.
- **OBS-AT-03**: Mars in Cancer and Sun in Scorpio qualifies.
- **OBS-AT-04**: Mars in Aries and Pluto in Scorpio qualifies.
- **OBS-AT-05**: Any same-sign pair is excluded; one-sided rulership is excluded.
- **OBS-AT-06**: Overlapping qualifying pairs are retained independently.
- **OBS-AT-07**: Reverse pair order cannot create a second result or a different pair ID.
- **OBS-AT-08**: No results shows the agreed Russian empty-state text.
- **OBS-AT-09**: Manual calculation, recalculation, clear and shared-URL restore behave consistently.
- **OBS-AT-10**: Detection alone does not change any channel award or ranking.
- **OBS-AT-11**: All four extracted lookup maps have their original values and all existing
  imports resolve through `channel-relations.js`; their old definitions are removed.
- **OBS-AT-12**: `rulersBySign` contains both rulers for all twelve signs; it is derived
  from the same `CHANNELS` data used by the baseline calculator.
- **OBS-AT-13**: No new JavaScript module remains unimported or duplicates a maintained catalog.
- **OBS-AT-14**: Domain reception results contain IDs only, no HTML or copied positions.


## Scope

The same reciprocal-rulership predicate evaluates each additional sign configuration, retaining separate instances according to the reception contract. The channel calculator can supply profile-specific sign memberships; its scoring rules are in [reception scoring](09-channel-receptions.md).
